
<?php

require_once __DIR__ . '/../../config/database.php';

class BusinessController
{
    private $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    /**
     * Register a new business.
     * The authenticated user who creates the business
     * automatically becomes its owner.
     */
    public function register($userId)
    {
        header('Content-Type: application/json; charset=utf-8');

        $data = json_decode(file_get_contents('php://input'), true);

        if (
            !is_array($data) ||
            empty($data['business_name']) ||
            empty($data['business_type'])
        ) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Business name and business type are required'
            ]);
            return;
        }

        $businessName = trim($data['business_name']);
        $businessType = trim($data['business_type']);

        if ($businessName === '' || $businessType === '') {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Business name and business type cannot be empty'
            ]);
            return;
        }

        try {
            $this->conn->beginTransaction();

            $sql = "INSERT INTO businesses
                    (
                        business_name,
                        business_type,
                        email,
                        phone,
                        gst_number,
                        address
                    )
                    VALUES
                    (
                        :business_name,
                        :business_type,
                        :email,
                        :phone,
                        :gst_number,
                        :address
                    )";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute([
                ':business_name' => $businessName,
                ':business_type' => $businessType,
                ':email' => $data['email'] ?? null,
                ':phone' => $data['phone'] ?? null,
                ':gst_number' => !empty($data['gst_number'])
                    ? trim($data['gst_number'])
                    : null,
                ':address' => $data['address'] ?? null
            ]);

            $businessId = (int) $this->conn->lastInsertId();

            // The person creating the business is always its owner.
            $ownerRole = 'owner';

            $sql = "INSERT INTO business_users
                    (business_id, user_id, role)
                    VALUES
                    (:business_id, :user_id, :role)";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute([
                ':business_id' => $businessId,
                ':user_id' => $userId,
                ':role' => $ownerRole
            ]);

            $this->conn->commit();

            http_response_code(201);

            echo json_encode([
                'success' => true,
                'message' => 'Business registered successfully',
                'business' => [
                    'id' => $businessId,
                    'business_name' => $businessName,
                    'business_type' => $businessType,
                    'owner_user_id' => $userId,
                    'role' => $ownerRole
                ]
            ]);

        } catch (PDOException $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            error_log('Business registration error: ' . $e->getMessage());

            if ($e->getCode() == '23000') {
                http_response_code(409);

                echo json_encode([
                    'success' => false,
                    'message' => 'Business details conflict with an existing record'
                ]);
            } else {
                http_response_code(500);

                echo json_encode([
                    'success' => false,
                    'message' => 'Business registration failed'
                ]);
            }
        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            error_log('Business registration error: ' . $e->getMessage());

            http_response_code(500);

            echo json_encode([
                'success' => false,
                'message' => 'Business registration failed'
            ]);
        }
    }

    /**
     * Show a business belonging to the authenticated user.
     */
    public function show($businessId, $userId)
    {
        $sql = "SELECT
                    b.id,
                    b.business_name,
                    b.business_type,
                    b.email,
                    b.phone,
                    b.gst_number,
                    b.address,
                    bu.role
                FROM businesses b
                INNER JOIN business_users bu
                    ON b.id = bu.business_id
                WHERE b.id = :business_id
                AND bu.user_id = :user_id";

        $stmt = $this->conn->prepare($sql);

        $stmt->execute([
            ':business_id' => $businessId,
            ':user_id' => $userId
        ]);

        $business = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$business) {
            http_response_code(404);

            echo json_encode([
                'success' => false,
                'message' => 'Business not found or access denied'
            ]);
            return;
        }

        $business['role'] = strtolower(trim($business['role']));

        echo json_encode([
            'success' => true,
            'business' => $business
        ]);
    }

    /**
     * List businesses belonging to the authenticated user.
     */
    public function index($userId)
    {
        $sql = "SELECT
                    b.id,
                    b.business_name,
                    b.business_type,
                    b.email,
                    b.phone,
                    b.gst_number,
                    b.address,
                    LOWER(TRIM(bu.role)) AS role
                FROM businesses b
                INNER JOIN business_users bu
                    ON b.id = bu.business_id
                WHERE bu.user_id = :user_id
                ORDER BY b.id DESC";

        $stmt = $this->conn->prepare($sql);

        $stmt->execute([
            ':user_id' => $userId
        ]);

        $businesses = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'count' => count($businesses),
            'businesses' => $businesses
        ]);
    }

    /**
     * Update business details.
     */
    public function update($businessId)
    {
        $data = json_decode(file_get_contents('php://input'), true);

        if (!is_array($data)) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Invalid request data'
            ]);
            return;
        }

        $allowedFields = [
            'business_name',
            'business_type',
            'email',
            'phone',
            'gst_number',
            'address'
        ];

        $updates = [];

        foreach ($allowedFields as $field) {
            if (array_key_exists($field, $data)) {
                $updates[$field] = is_string($data[$field])
                    ? trim($data[$field])
                    : $data[$field];
            }
        }

        if (empty($updates)) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'No valid fields provided for update'
            ]);
            return;
        }

        if (
            (isset($updates['business_name']) && $updates['business_name'] === '') ||
            (isset($updates['business_type']) && $updates['business_type'] === '')
        ) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Business name and type cannot be empty'
            ]);
            return;
        }

        $setClauses = [];

        foreach (array_keys($updates) as $field) {
            $setClauses[] = "$field = :$field";
        }

        $sql = "UPDATE businesses
                SET " . implode(', ', $setClauses) . "
                WHERE id = :business_id";

        try {
            $stmt = $this->conn->prepare($sql);

            foreach ($updates as $field => $value) {
                $stmt->bindValue(":$field", $value);
            }

            $stmt->bindValue(
                ':business_id',
                $businessId,
                PDO::PARAM_INT
            );

            $stmt->execute();

            echo json_encode([
                'success' => true,
                'message' => 'Business updated successfully'
            ]);

        } catch (PDOException $e) {
            error_log('Business update error: ' . $e->getMessage());

            http_response_code(500);

            echo json_encode([
                'success' => false,
                'message' => 'Business update failed'
            ]);
        }
    }
}
