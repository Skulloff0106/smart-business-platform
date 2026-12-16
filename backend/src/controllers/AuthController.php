<?php

require_once __DIR__ . '/../../config/database.php';

class AuthController
{
    private $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    public function register()
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            empty($data['name']) ||
            empty($data['email']) ||
            empty($data['password'])
        ) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Name, email and password are required"
            ]);
            return;
        }

        if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Invalid email address"
            ]);
            return;
        }

        if (strlen($data['password']) < 8) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Password must contain at least 8 characters"
            ]);
            return;
        }

        $name = trim($data['name']);
        $email = strtolower(trim($data['email']));
        $passwordHash = password_hash(
            $data['password'],
            PASSWORD_DEFAULT
        );

        try {
            $sql = "INSERT INTO users (name, email, password_hash)
                    VALUES (:name, :email, :password_hash)";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute([
                ':name' => $name,
                ':email' => $email,
                ':password_hash' => $passwordHash
            ]);

            http_response_code(201);

            echo json_encode([
                "success" => true,
                "message" => "User registered successfully"
            ]);

        } catch (PDOException $e) {
            if ($e->getCode() == 23000) {
                http_response_code(409);

                echo json_encode([
                    "success" => false,
                    "message" => "Email already registered"
                ]);
            } else {
                http_response_code(500);

                echo json_encode([
                    "success" => false,
                    "message" => "Registration failed"
                ]);
            }
        }
    }
public function login()
{
    $data = json_decode(file_get_contents("php://input"), true);

    if (empty($data['email']) || empty($data['password'])) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Email and password are required"
        ]);
        return;
    }

    $email = strtolower(trim($data['email']));

    $sql = "SELECT id, name, email, password_hash
            FROM users
            WHERE email = :email";

    $stmt = $this->conn->prepare($sql);
    $stmt->execute([':email' => $email]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($data['password'], $user['password_hash'])) {
        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password"
        ]);
        return;
    }

    // Generate a secure random access token
$token = bin2hex(random_bytes(32));

// Store only the SHA-256 hash in the database
$tokenHash = hash('sha256', $token);

// Set token expiry to 24 hours
$expiresAt = date('Y-m-d H:i:s', time() + 86400);

// Save token hash in database
$sql = "INSERT INTO personal_access_tokens
        (user_id, token_hash, expires_at)
        VALUES (:user_id, :token_hash, :expires_at)";

$stmt = $this->conn->prepare($sql);

$stmt->execute([
    ':user_id' => $user['id'],
    ':token_hash' => $tokenHash,
    ':expires_at' => $expiresAt
]);

http_response_code(200);

echo json_encode([
    "success" => true,
    "message" => "Login successful",
    "access_token" => $token,
    "token_type" => "Bearer",
    "expires_at" => $expiresAt,
    "user" => [
        "id" => $user['id'],
        "name" => $user['name'],
        "email" => $user['email']
    ]
]);
}
public function logout($token)
{
    $tokenHash = hash('sha256', $token);

    $sql = "DELETE FROM personal_access_tokens
            WHERE token_hash = :token_hash";

    $stmt = $this->conn->prepare($sql);
    $stmt->execute([
        ':token_hash' => $tokenHash
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Logout successful"
    ]);
}
}
