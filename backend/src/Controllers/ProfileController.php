<?php

class ProfileController
{
    public function show($userId)
    {
        require_once __DIR__ . '/../../config/database.php';

        $database = new Database();
        $conn = $database->connect();

        $sql = "SELECT id, name, email, created_at
                FROM users
                WHERE id = :id";

        $stmt = $conn->prepare($sql);
        $stmt->execute([':id' => $userId]);

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "User not found"
            ]);
            return;
        }

        echo json_encode([
            "success" => true,
            "user" => $user
        ]);
    }
}
