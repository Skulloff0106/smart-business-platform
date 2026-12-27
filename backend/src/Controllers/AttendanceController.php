<?php

require_once __DIR__ . '/../../config/database.php';

class AttendanceController
{
    private PDO $conn;

    public function __construct()
    {
        $this->conn = (new Database())->connect();
    }

    private function respond(int $status, array $payload): void
    {
        http_response_code($status);
        echo json_encode($payload);
    }

    private function input(): array
    {
        $data = json_decode(file_get_contents('php://input'), true);
        return is_array($data) ? $data : [];
    }

    public function index(int $businessId, int $userId, string $role): void
    {
        $date = $_GET['date'] ?? date('Y-m-d');
        if (!$this->validDate($date)) {
            $this->respond(400, ['success' => false, 'message' => 'Date must use YYYY-MM-DD format']);
            return;
        }

        $isManager = in_array($role, ['owner', 'manager'], true);
        $employeeSql = "SELECT u.id, u.name, u.email, LOWER(TRIM(bu.role)) AS role
                        FROM business_users bu JOIN users u ON u.id = bu.user_id
                        WHERE bu.business_id = :business_id ORDER BY u.name";
        $employeeStmt = $this->conn->prepare($employeeSql);
        $employeeStmt->execute([':business_id' => $businessId]);
        $employees = $employeeStmt->fetchAll(PDO::FETCH_ASSOC);

        $sql = "SELECT a.id, a.user_id, u.name, u.email, a.attendance_date, a.status,
                       a.check_in, a.check_out, a.notes,
                       CASE WHEN a.check_in IS NOT NULL
                         THEN TIMESTAMPDIFF(MINUTE, a.check_in, COALESCE(a.check_out, NOW()))
                         ELSE 0 END AS worked_minutes
                FROM attendance a JOIN users u ON u.id = a.user_id
                WHERE a.business_id = :business_id AND a.attendance_date = :attendance_date";
        $params = [':business_id' => $businessId, ':attendance_date' => $date];
        if (!$isManager) {
            $sql .= " AND a.user_id = :user_id";
            $params[':user_id'] = $userId;
            $employees = array_values(array_filter($employees, fn($e) => (int)$e['id'] === $userId));
        }
        $sql .= " ORDER BY u.name";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        $records = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $byUser = [];
        foreach ($records as $record) $byUser[(int)$record['user_id']] = $record;

        $rows = [];
        foreach ($employees as $employee) {
            $record = $byUser[(int)$employee['id']] ?? null;
            $rows[] = [
                'user_id' => (int)$employee['id'],
                'name' => $employee['name'],
                'email' => $employee['email'],
                'role' => $employee['role'],
                'attendance_id' => $record['id'] ?? null,
                'status' => $record['status'] ?? 'NOT_MARKED',
                'check_in' => $record['check_in'] ?? null,
                'check_out' => $record['check_out'] ?? null,
                'worked_minutes' => (int)($record['worked_minutes'] ?? 0),
                'notes' => $record['notes'] ?? null
            ];
        }

        $summary = ['total' => count($rows), 'present' => 0, 'absent' => 0, 'late' => 0, 'on_leave' => 0, 'not_marked' => 0];
        foreach ($rows as $row) {
            $key = match ($row['status']) {
                'PRESENT' => 'present', 'ABSENT' => 'absent', 'LATE' => 'late',
                'ON_LEAVE' => 'on_leave', default => 'not_marked'
            };
            $summary[$key]++;
        }

        $this->respond(200, ['success' => true, 'date' => $date, 'summary' => $summary, 'attendance' => $rows, 'can_manage' => false, 'can_self_check' => ($role === 'employee')]);
    }

    public function mark(int $businessId, int $userId): void
    {
        $data = $this->input();
        $employeeId = filter_var($data['user_id'] ?? null, FILTER_VALIDATE_INT);
        $date = $data['date'] ?? date('Y-m-d');
        $status = strtoupper(trim((string)($data['status'] ?? '')));
        $notes = isset($data['notes']) ? trim((string)$data['notes']) : null;
        if (!$employeeId || !$this->validDate($date) || !in_array($status, ['PRESENT','ABSENT','LATE','ON_LEAVE'], true)) {
            $this->respond(400, ['success' => false, 'message' => 'Select a valid employee, date and attendance status']);
            return;
        }
        if ($notes !== null && strlen($notes) > 255) {
            $this->respond(400, ['success' => false, 'message' => 'Notes cannot exceed 255 characters']);
            return;
        }
        $member = $this->conn->prepare("SELECT 1 FROM business_users WHERE business_id = :business_id AND user_id = :user_id");
        $member->execute([':business_id' => $businessId, ':user_id' => $employeeId]);
        if (!$member->fetchColumn()) {
            $this->respond(404, ['success' => false, 'message' => 'Employee is not a member of this business']);
            return;
        }
        $sql = "INSERT INTO attendance (business_id,user_id,attendance_date,status,notes,marked_by)
                VALUES (:business_id,:user_id,:attendance_date,:status,:notes,:marked_by)
                ON DUPLICATE KEY UPDATE status=VALUES(status), notes=VALUES(notes), marked_by=VALUES(marked_by)";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':business_id'=>$businessId, ':user_id'=>$employeeId, ':attendance_date'=>$date,
            ':status'=>$status, ':notes'=>$notes, ':marked_by'=>$userId]);
        $this->respond(200, ['success'=>true, 'message'=>'Attendance saved']);
    }

    public function checkIn(int $businessId, int $userId): void
    {
        $data = $this->input();
        $date = $data['date'] ?? date('Y-m-d');
        if (!$this->validDate($date)) {
            $this->respond(400, ['success' => false, 'message' => 'A valid attendance date is required']);
            return;
        }
        $stmt = $this->conn->prepare("INSERT INTO attendance (business_id,user_id,attendance_date,status,check_in,marked_by)
            VALUES (:business_id,:user_id,:attendance_date,'PRESENT',NOW(),:marked_by)
            ON DUPLICATE KEY UPDATE
              check_in = IF(check_in IS NULL, NOW(), check_in),
              status = IF(status='LATE','LATE','PRESENT')");
        $stmt->execute([':business_id'=>$businessId, ':user_id'=>$userId, ':attendance_date'=>$date, ':marked_by'=>$userId]);
        $this->respond(200, ['success'=>true, 'message'=>'Check-in recorded']);
    }

    public function checkOut(int $businessId, int $userId): void
    {
        $data = $this->input();
        $date = $data['date'] ?? date('Y-m-d');
        if (!$this->validDate($date)) {
            $this->respond(400, ['success' => false, 'message' => 'A valid attendance date is required']);
            return;
        }
        $stmt = $this->conn->prepare("UPDATE attendance SET check_out=NOW()
            WHERE business_id=:business_id AND user_id=:user_id AND attendance_date=:attendance_date
              AND check_in IS NOT NULL AND check_out IS NULL");
        $stmt->execute([':business_id'=>$businessId, ':user_id'=>$userId, ':attendance_date'=>$date]);
        if ($stmt->rowCount() === 0) {
            $this->respond(409, ['success'=>false, 'message'=>'No active check-in was found for today']);
            return;
        }
        $this->respond(200, ['success'=>true, 'message'=>'Check-out recorded']);
    }

    private function validDate($date): bool
    {
        if (!is_string($date) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) return false;
        $parsed = DateTime::createFromFormat('!Y-m-d', $date);
        return $parsed && $parsed->format('Y-m-d') === $date;
    }
}
