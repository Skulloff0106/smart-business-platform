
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

    /**
     * Send a clean JSON response.
     */
    private function respond($statusCode, array $data)
    {
        if (ob_get_level() > 0) {
            ob_clean();
        }

        http_response_code($statusCode);

        header('Content-Type: application/json; charset=utf-8');

        echo json_encode(
            $data,
            JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
        );

        exit;
    }

    /**
     * Generate and store a hashed access token.
     */
    private function createAccessToken($userId)
    {
        $token = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $token);
        $expiresAt = date('Y-m-d H:i:s', time() + 86400);

        $sql = "INSERT INTO personal_access_tokens
                (user_id, token_hash, expires_at)
                VALUES (:user_id, :token_hash, :expires_at)";

        $stmt = $this->conn->prepare($sql);

        $stmt->execute([
            ':user_id' => $userId,
            ':token_hash' => $tokenHash,
            ':expires_at' => $expiresAt
        ]);

        return [
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt
        ];
    }

    /**
     * Register a new user.
     */
    public function register()
    {
        $data = json_decode(file_get_contents('php://input'), true);

        if (
            !is_array($data) ||
            empty($data['name']) ||
            empty($data['email']) ||
            empty($data['password'])
        ) {
            $this->respond(400, [
                'success' => false,
                'message' => 'Name, email and password are required'
            ]);
        }

        $name = trim($data['name']);
        $email = strtolower(trim($data['email']));
        $password = $data['password'];

        if ($name === '') {
            $this->respond(400, [
                'success' => false,
                'message' => 'Name cannot be empty'
            ]);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->respond(400, [
                'success' => false,
                'message' => 'Invalid email address'
            ]);
        }

        if (!is_string($password) || strlen($password) < 8) {
            $this->respond(400, [
                'success' => false,
                'message' => 'Password must contain at least 8 characters'
            ]);
        }

        try {
            $passwordHash = password_hash($password, PASSWORD_DEFAULT);

            $this->conn->beginTransaction();

            $sql = "INSERT INTO users (name, email, password_hash)
                    VALUES (:name, :email, :password_hash)";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute([
                ':name' => $name,
                ':email' => $email,
                ':password_hash' => $passwordHash
            ]);

            $userId = $this->conn->lastInsertId();

            $tokenData = $this->createAccessToken($userId);

            $this->conn->commit();

            $this->respond(201, [
                'success' => true,
                'message' => 'Registration successful',
                'access_token' => $tokenData['access_token'],
                'token_type' => $tokenData['token_type'],
                'expires_at' => $tokenData['expires_at'],
                'user' => [
                    'id' => $userId,
                    'name' => $name,
                    'email' => $email
                ]
            ]);

        } catch (PDOException $e) {

            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    'success' => false,
                    'message' => 'Email already registered'
                ]);
            }

            error_log('Registration database error: ' . $e->getMessage());

            $this->respond(500, [
                'success' => false,
                'message' => 'Registration failed'
            ]);

        } catch (Throwable $e) {

            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            error_log('Registration error: ' . $e->getMessage());

            $this->respond(500, [
                'success' => false,
                'message' => 'Registration failed'
            ]);
        }
    }

    /**
     * Authenticate an existing user.
     */
    public function login()
    {
        $data = json_decode(file_get_contents('php://input'), true);

        if (
            !is_array($data) ||
            empty($data['email']) ||
            empty($data['password'])
        ) {
            $this->respond(400, [
                'success' => false,
                'message' => 'Email and password are required'
            ]);
        }

        $email = strtolower(trim($data['email']));

        try {
            $sql = "SELECT id, name, email, password_hash, must_change_password
                    FROM users
                    WHERE email = :email
                    LIMIT 1";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':email' => $email]);

            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (
                !$user ||
                !password_verify($data['password'], $user['password_hash'])
            ) {
                $this->respond(401, [
                    'success' => false,
                    'message' => 'Invalid email or password'
                ]);
            }

            $tokenData = $this->createAccessToken($user['id']);

            $this->respond(200, [
                'success' => true,
                'message' => 'Login successful',
                'access_token' => $tokenData['access_token'],
                'token_type' => $tokenData['token_type'],
                'expires_at' => $tokenData['expires_at'],
                'user' => [
                    'id' => $user['id'],
                    'name' => $user['name'],
                    'email' => $user['email'],
                    'must_change_password' => (bool)$user['must_change_password']
                ]
            ]);

        } catch (Throwable $e) {

            error_log('Login error: ' . $e->getMessage());

            $this->respond(500, [
                'success' => false,
                'message' => 'Login failed'
            ]);
        }
    }

    /**
     * Revoke an access token.
     */
    public function logout($token)
    {
        try {
            $tokenHash = hash('sha256', $token);

            $sql = "DELETE FROM personal_access_tokens
                    WHERE token_hash = :token_hash";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute([
                ':token_hash' => $tokenHash
            ]);

            $this->respond(200, [
                'success' => true,
                'message' => 'Logout successful'
            ]);

        } catch (Throwable $e) {

            error_log('Logout error: ' . $e->getMessage());

            $this->respond(500, [
                'success' => false,
                'message' => 'Logout failed'
            ]);
        }
    }
}
