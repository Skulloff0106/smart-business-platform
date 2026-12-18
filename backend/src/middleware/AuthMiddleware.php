<?php

require_once __DIR__ . '/../../config/database.php';

class AuthMiddleware
{
    public static function authenticate()
    {
        $headers = getallheaders();

        $authHeader = $headers['Authorization']
            ?? $headers['authorization']
            ?? '';

        if (!preg_match('/^Bearer\s+(\S+)$/i', $authHeader, $matches)) {
            http_response_code(401);

            echo json_encode([
                "success" => false,
                "message" => "Access token required"
            ]);

            exit;
        }

        $token = $matches[1];
        $tokenHash = hash('sha256', $token);

        $database = new Database();
        $conn = $database->connect();

        $sql = "SELECT user_id
                FROM personal_access_tokens
                WHERE token_hash = :token_hash
                AND expires_at > NOW()";

        $stmt = $conn->prepare($sql);

        $stmt->execute([
            ':token_hash' => $tokenHash
        ]);

        $tokenRecord = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$tokenRecord) {
            http_response_code(401);

            echo json_encode([
                "success" => false,
                "message" => "Invalid or expired access token"
            ]);

            exit;
        }

        return $tokenRecord['user_id'];
    }

    public static function requireBusinessRole($businessId, $userId, $allowedRoles)
    {
        $database = new Database();
        $conn = $database->connect();

        $sql = "SELECT role
                FROM business_users
                WHERE business_id = :business_id
                  AND user_id = :user_id";

        $stmt = $conn->prepare($sql);
        $stmt->execute([
            ':business_id' => $businessId,
            ':user_id' => $userId
        ]);

        $membership = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$membership) {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "message" => "You do not have access to this business"
            ]);
            exit;
        }

        if (!in_array($membership['role'], $allowedRoles, true)) {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "message" => "Insufficient permissions"
            ]);
            exit;
        }

        return $membership['role'];
    }
}
