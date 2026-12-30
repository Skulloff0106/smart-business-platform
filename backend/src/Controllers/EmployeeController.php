<?php
require_once __DIR__ . '/../../config/database.php';

class EmployeeController
{
    private PDO $conn;

    public function __construct()
    {
        $this->conn = (new Database())->connect();
    }

    private function respond(int $status, array $payload): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }

    private function input(): array
    {
        $data = json_decode(file_get_contents('php://input'), true);
        return is_array($data) ? $data : [];
    }

    private function normalize(array $row): array
    {
        return [
            'name' => trim((string)($row['name'] ?? $row['Name'] ?? '')),
            'email' => strtolower(trim((string)($row['email'] ?? $row['Email'] ?? ''))),
            'role' => ucfirst(strtolower(trim((string)($row['role'] ?? $row['Role'] ?? 'Employee'))))
        ];
    }

    private function validate(array $row): ?string
    {
        if ($row['name'] === '' || strlen($row['name']) > 100) return 'Name is required (maximum 100 characters).';
        if (!filter_var($row['email'], FILTER_VALIDATE_EMAIL) || strlen($row['email']) > 150) return 'A valid email address is required.';
        if (!in_array($row['role'], ['Manager', 'Employee'], true)) return 'Role must be Manager or Employee.';
        return null;
    }

    public function index(int $businessId): void
    {
        $stmt = $this->conn->prepare(
            "SELECT u.id, u.name, u.email, bu.role, bu.created_at
             FROM business_users bu JOIN users u ON u.id = bu.user_id
             WHERE bu.business_id = :business_id AND LOWER(bu.role) <> 'owner'
             ORDER BY u.name"
        );
        $stmt->execute([':business_id' => $businessId]);
        $this->respond(200, ['success' => true, 'employees' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    public function create(int $businessId): void
    {
        $row = $this->normalize($this->input());
        if ($error = $this->validate($row)) { $this->respond(422, ['success'=>false,'message'=>$error]); return; }

        try {
            $this->conn->beginTransaction();
            $check = $this->conn->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
            $check->execute([':email'=>$row['email']]);
            if ($check->fetchColumn()) {
                $this->conn->rollBack();
                $this->respond(409, ['success'=>false,'message'=>'This email already has a NEXORA account. Use another email.']);
                return;
            }

            $temporaryPassword = bin2hex(random_bytes(6)) . 'A!';
            $insert = $this->conn->prepare('INSERT INTO users (name,email,password_hash,must_change_password) VALUES (:name,:email,:password_hash,1)');
            $insert->execute([':name'=>$row['name'],':email'=>$row['email'],':password_hash'=>password_hash($temporaryPassword, PASSWORD_DEFAULT)]);
            $userId = (int)$this->conn->lastInsertId();

            $membership = $this->conn->prepare('INSERT INTO business_users (business_id,user_id,role) VALUES (:business_id,:user_id,:role)');
            $membership->execute([':business_id'=>$businessId,':user_id'=>$userId,':role'=>$row['role']]);
            $this->conn->commit();

            $this->respond(201, ['success'=>true,'message'=>'Employee account created. Share the temporary password securely.','employee'=>['id'=>$userId,'name'=>$row['name'],'email'=>$row['email'],'role'=>$row['role']],'temporary_password'=>$temporaryPassword]);
        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) $this->conn->rollBack();
            error_log('Employee create error: '.$e->getMessage());
            $this->respond(500, ['success'=>false,'message'=>'Could not create employee account.']);
        }
    }

    public function update(int $businessId, int $employeeId): void
    {
        $row = $this->normalize($this->input());
        if ($error = $this->validate($row)) { $this->respond(422, ['success'=>false,'message'=>$error]); return; }

        $member = $this->conn->prepare("SELECT u.id FROM users u JOIN business_users bu ON bu.user_id=u.id WHERE bu.business_id=:business_id AND u.id=:user_id AND LOWER(bu.role)<>'owner'");
        $member->execute([':business_id'=>$businessId,':user_id'=>$employeeId]);
        if (!$member->fetchColumn()) { $this->respond(404,['success'=>false,'message'=>'Employee not found.']); return; }

        try {
            $this->conn->beginTransaction();
            $updateUser = $this->conn->prepare('UPDATE users SET name=:name,email=:email WHERE id=:id');
            $updateUser->execute([':name'=>$row['name'],':email'=>$row['email'],':id'=>$employeeId]);
            $updateRole = $this->conn->prepare("UPDATE business_users SET role=:role WHERE business_id=:business_id AND user_id=:user_id AND LOWER(role)<>'owner'");
            $updateRole->execute([':role'=>$row['role'],':business_id'=>$businessId,':user_id'=>$employeeId]);
            $this->conn->commit();
            $this->respond(200,['success'=>true,'message'=>'Employee updated.','employee'=>['id'=>$employeeId]+$row]);
        } catch (PDOException $e) {
            if ($this->conn->inTransaction()) $this->conn->rollBack();
            if ($e->getCode()==='23000') { $this->respond(409,['success'=>false,'message'=>'That email address is already registered.']); return; }
            error_log('Employee update error: '.$e->getMessage());
            $this->respond(500,['success'=>false,'message'=>'Could not update employee.']);
        }
    }

    public function import(int $businessId): void
    {
        $data = $this->input();
        $rows = $data['employees'] ?? null;
        if (!is_array($rows) || count($rows) < 1 || count($rows) > 500) {
            $this->respond(422,['success'=>false,'message'=>'Provide between 1 and 500 employee rows.']); return;
        }

        $results = [];
        $seen = [];
        foreach ($rows as $index => $raw) {
            $row = $this->normalize(is_array($raw) ? $raw : []);
            $error = $this->validate($row);
            $emailKey = $row['email'];
            if (!$error && isset($seen[$emailKey])) $error = 'Duplicate email in this import file.';
            $seen[$emailKey] = true;

            if (!$error) {
                $exists = $this->conn->prepare('SELECT id FROM users WHERE email=:email LIMIT 1');
                $exists->execute([':email'=>$row['email']]);
                if ($exists->fetchColumn()) $error = 'Email already has a NEXORA account.';
            }
            if ($error) {
                $results[] = ['row'=>$index+2,'name'=>$row['name'],'email'=>$row['email'],'status'=>'failed','message'=>$error];
                continue;
            }

            try {
                $this->conn->beginTransaction();
                $password = bin2hex(random_bytes(6)).'A!';
                $user = $this->conn->prepare('INSERT INTO users (name,email,password_hash,must_change_password) VALUES (:name,:email,:password_hash,1)');
                $user->execute([':name'=>$row['name'],':email'=>$row['email'],':password_hash'=>password_hash($password,PASSWORD_DEFAULT)]);
                $userId = (int)$this->conn->lastInsertId();
                $membership = $this->conn->prepare('INSERT INTO business_users (business_id,user_id,role) VALUES (:business_id,:user_id,:role)');
                $membership->execute([':business_id'=>$businessId,':user_id'=>$userId,':role'=>$row['role']]);
                $this->conn->commit();
                $results[] = ['row'=>$index+2,'name'=>$row['name'],'email'=>$row['email'],'role'=>$row['role'],'status'=>'created','temporary_password'=>$password,'message'=>'Account created'];
            } catch (Throwable $e) {
                if ($this->conn->inTransaction()) $this->conn->rollBack();
                error_log('Employee import row error: '.$e->getMessage());
                $results[] = ['row'=>$index+2,'name'=>$row['name'],'email'=>$row['email'],'status'=>'failed','message'=>'Database rejected this row.'];
            }
        }
        $created = count(array_filter($results, fn($r)=>$r['status']==='created'));
        $this->respond(200,['success'=>true,'summary'=>['total'=>count($results),'created'=>$created,'failed'=>count($results)-$created],'results'=>$results]);
    }

    public function previewXlsx(): void
    {
        if (!class_exists('ZipArchive') || !class_exists('DOMDocument')) {
            $this->respond(501,['success'=>false,'message'=>'Excel preview is unavailable on this server.']); return;
        }
        if (empty($_FILES['file']['tmp_name']) || ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            $this->respond(400,['success'=>false,'message'=>'Upload a valid .xlsx file.']); return;
        }
        if (strtolower(pathinfo($_FILES['file']['name'] ?? '', PATHINFO_EXTENSION)) !== 'xlsx' ||
            (int)($_FILES['file']['size'] ?? 0) > 5 * 1024 * 1024) {
            $this->respond(422,['success'=>false,'message'=>'Excel file must be .xlsx and no larger than 5 MB.']); return;
        }
        $zip = new ZipArchive();
        if ($zip->open($_FILES['file']['tmp_name']) !== true) { $this->respond(400,['success'=>false,'message'=>'Could not read the Excel file.']); return; }

        $shared = [];
        $sharedXml = $zip->getFromName('xl/sharedStrings.xml');
        if ($sharedXml !== false) {
            $doc = new DOMDocument(); $doc->loadXML($sharedXml);
            foreach ($doc->getElementsByTagName('si') as $si) {
                $value=''; foreach ($si->getElementsByTagName('t') as $t) $value .= $t->textContent;
                $shared[]=$value;
            }
        }
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();
        if ($sheet === false) { $this->respond(400,['success'=>false,'message'=>'The workbook has no first worksheet.']); return; }
        $doc = new DOMDocument();
        if (!@$doc->loadXML($sheet)) { $this->respond(400,['success'=>false,'message'=>'The worksheet is invalid.']); return; }
        $matrix=[];
        foreach ($doc->getElementsByTagName('row') as $xmlRow) {
            $line=[];
            foreach ($xmlRow->getElementsByTagName('c') as $cell) {
                $ref=$cell->getAttribute('r');
                preg_match('/^[A-Z]+/',$ref,$m);
                $letters=$m[0]??'A'; $col=0;
                foreach (str_split($letters) as $char) $col=$col*26+(ord($char)-64);
                $col--;
                $value='';
                $v=$cell->getElementsByTagName('v')->item(0);
                if ($cell->getAttribute('t')==='s' && $v) $value=$shared[(int)$v->textContent]??'';
                elseif ($cell->getAttribute('t')==='inlineStr') { $is=$cell->getElementsByTagName('t')->item(0); $value=$is?$is->textContent:''; }
                elseif ($v) $value=$v->textContent;
                $line[$col]=$value;
            }
            if ($line) { ksort($line); $matrix[]=array_values($line); }
        }
        if (count($matrix)<2) { $this->respond(422,['success'=>false,'message'=>'The worksheet must contain a header row and at least one employee.']); return; }
        $headers=array_map(fn($h)=>strtolower(trim((string)$h)),array_shift($matrix));
        $rows=[];
        foreach ($matrix as $line) {
            $assoc=[]; foreach ($headers as $i=>$header) $assoc[$header]=$line[$i]??'';
            $rows[]=['name'=>$assoc['name']??'','email'=>$assoc['email']??'','role'=>$assoc['role']??'Employee'];
        }
        $this->respond(200,['success'=>true,'employees'=>$rows]);
    }
    public function resetPassword(int $businessId, int $employeeId): void
    {
        // A named lock per employee. GET_LOCK(name, 0) returns immediately when another
        // reset for the same employee is in flight, so only one temporary password is
        // ever issued at a time. The password the owner sees is always the stored one.
        // (GET_LOCK works on both MySQL 8.4 and MariaDB; FOR UPDATE NOWAIT is MySQL-only.)
        $lockName = 'nexora_reset_' . $businessId . '_' . $employeeId;

        try {
            $lockStmt = $this->conn->prepare('SELECT GET_LOCK(:name, 0)');
            $lockStmt->execute([':name' => $lockName]);
            if ((string)$lockStmt->fetchColumn() !== '1') {
                $this->respond(409, [
                    'success' => false,
                    'message' => 'A password reset for this employee is already in progress. Try again in a moment.'
                ]);
                return;
            }
        } catch (Throwable $e) {
            error_log('Employee password reset lock error: ' . $e->getMessage());
            $this->respond(500, ['success' => false, 'message' => 'Could not reset employee password']);
            return;
        }

        try {
            $this->conn->beginTransaction();

            $member = $this->conn->prepare(
                "SELECT bu.role
                   FROM business_users bu
                  WHERE bu.business_id = :business_id
                    AND bu.user_id = :user_id
                  LIMIT 1
                  FOR UPDATE"
            );
            $member->execute([
                ':business_id' => $businessId,
                ':user_id' => $employeeId
            ]);
            $role = $member->fetchColumn();

            if ($role === false) {
                $this->conn->rollBack();
                $this->respond(404, [
                    'success' => false,
                    'message' => 'Employee not found in this business'
                ]);
                return;
            }

            if (strtolower(trim((string)$role)) === 'owner') {
                $this->conn->rollBack();
                $this->respond(403, [
                    'success' => false,
                    'message' => 'Owner passwords cannot be reset from the employee page'
                ]);
                return;
            }

            $temporaryPassword = bin2hex(random_bytes(16)) . 'N!';
            $passwordHash = password_hash($temporaryPassword, PASSWORD_DEFAULT);

            $update = $this->conn->prepare(
                'UPDATE users
                 SET password_hash = :password_hash,
                     must_change_password = 1,
                     password_changed_at = NULL
                 WHERE id = :id'
            );
            $update->execute([
                ':password_hash' => $passwordHash,
                ':id' => $employeeId
            ]);

            // Revoke every existing session so the old password cannot keep a session alive.
            $revoke = $this->conn->prepare(
                'DELETE FROM personal_access_tokens WHERE user_id = :user_id'
            );
            $revoke->execute([':user_id' => $employeeId]);

            $this->conn->commit();

            $this->respond(200, [
                'success' => true,
                'message' => 'Temporary password generated. Share it securely.',
                'temporary_password' => $temporaryPassword
            ]);
        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            error_log('Employee password reset error: ' . $e->getMessage());
            $this->respond(500, [
                'success' => false,
                'message' => 'Could not reset employee password'
            ]);
        } finally {
            $release = $this->conn->prepare('SELECT RELEASE_LOCK(:name)');
            $release->execute([':name' => $lockName]);
        }
    }
}
