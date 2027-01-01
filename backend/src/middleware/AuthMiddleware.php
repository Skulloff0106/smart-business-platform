<?php

require_once __DIR__ . '/../../config/database.php';

class AuthMiddleware
{
    public static function authenticate()
    {
        $headers = function_exists('getallheaders')
            ? array_change_key_case(getallheaders(), CASE_LOWER)
            : [];

        $authHeader = $headers['authorization']
            ?? $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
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

    public static function requireBusinessRole(
        $businessId,
        $userId,
        $allowedRoles
    ) {
        $database = new Database();
        $conn = $database->connect();

        $sql = "SELECT role
                FROM business_users
                WHERE business_id = :business_id
                  AND user_id = :user_id
                LIMIT 1";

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

        $actualRole = strtolower(trim((string) $membership['role']));

        $normalizedAllowedRoles = array_map(
            static function ($role) {
                return strtolower(trim((string) $role));
            },
            $allowedRoles
        );

        if (!in_array($actualRole, $normalizedAllowedRoles, true)) {
            http_response_code(403);

            echo json_encode([
                "success" => false,
                "message" => "Insufficient permissions"
            ]);

            exit;
        }

        return $actualRole;
    }
}
