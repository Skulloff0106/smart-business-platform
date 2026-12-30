<?php
require_once __DIR__ . '/../../config/database.php';

class AccountController
{
    private PDO $conn;

    public function __construct()
    {
        $this->conn = (new Database())->connect();
    }

    private function respond(int $status, array $payload): void
    {
        if (ob_get_level() > 0) ob_clean();
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
        exit;
    }

    public function changePassword(int $userId): void
    {
        $data = json_decode(file_get_contents('php://input'), true);

        if (!is_array($data)) {
            $this->respond(400, ['success'=>false,'message'=>'Invalid request body']);
        }

        $current = $data['current_password'] ?? '';
        $new = $data['new_password'] ?? '';

        if (!is_string($current) || $current === '' ||
            !is_string($new) || strlen($new) < 8 || strlen($new) > 200) {
            $this->respond(422, [
                'success'=>false,
                'message'=>'Enter your current password and a new password of at least 8 characters'
            ]);
        }

        $stmt = $this->conn->prepare('SELECT password_hash FROM users WHERE id=:id LIMIT 1');
        $stmt->execute([':id'=>$userId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($current, $user['password_hash'])) {
            $this->respond(401, ['success'=>false,'message'=>'Current password is incorrect']);
        }

        if (password_verify($new, $user['password_hash'])) {
            $this->respond(422, ['success'=>false,'message'=>'New password must differ from current password']);
        }

        $update = $this->conn->prepare(
            'UPDATE users
             SET password_hash=:hash, must_change_password=0, password_changed_at=NOW()
             WHERE id=:id'
        );
        $update->execute([
            ':hash'=>password_hash($new, PASSWORD_DEFAULT),
            ':id'=>$userId
        ]);

        $this->respond(200, ['success'=>true,'message'=>'Password changed successfully']);
    }
}