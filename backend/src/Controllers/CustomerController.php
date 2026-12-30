<?php

require_once __DIR__ . '/../../config/database.php';

class CustomerController
{
    private $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    private function respond($statusCode, $data)
    {
        http_response_code($statusCode);
        echo json_encode($data);
    }

    private function getCustomer($businessId, $customerId)
    {
        $sql = "SELECT id, business_id, customer_name, email, phone,
                       address, gst_number, created_at, updated_at
                FROM customers
                WHERE business_id = :business_id
                  AND id = :customer_id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':business_id' => $businessId,
            ':customer_id' => $customerId
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function index($businessId)
    {
        try {
            $sql = "SELECT id, business_id, customer_name, email, phone,
                           address, gst_number, created_at, updated_at
                    FROM customers
                    WHERE business_id = :business_id
                    ORDER BY id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $customers = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($customers),
                "customers" => $customers
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve customers"
            ]);
        }
    }

    public function show($businessId, $customerId)
    {
        try {
            $customer = $this->getCustomer($businessId, $customerId);

            if (!$customer) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Customer not found"
                ]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "customer" => $customer
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve customer"
            ]);
        }
    }

    public function store($businessId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data['customer_name']) ||
            !is_string($data['customer_name'])
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "A valid customer name is required"
            ]);
            return;
        }

        $customerName = trim($data['customer_name']);

        if ($customerName === '' || strlen($customerName) > 150) {
            $this->respond(400, [
                "success" => false,
                "message" => "Customer name must be between 1 and 150 characters"
            ]);
            return;
        }

        $email = $data['email'] ?? null;
        $phone = $data['phone'] ?? null;
        $address = $data['address'] ?? null;
        $gstNumber = $data['gst_number'] ?? null;

        if (
            ($email !== null && (!is_string($email) || strlen($email) > 150)) ||
            ($phone !== null && (!is_string($phone) || strlen($phone) > 20)) ||
            ($address !== null && !is_string($address)) ||
            ($gstNumber !== null && (!is_string($gstNumber) || strlen($gstNumber) > 15))
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid email, phone, address, or GST number"
            ]);
            return;
        }

        if ($email !== null) {
            $email = trim($email);

            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid email address"
                ]);
                return;
            }

            if ($email === '') {
                $email = null;
            }
        }

        if ($gstNumber !== null) {
            $gstNumber = strtoupper(trim($gstNumber));

            if ($gstNumber === '') {
                $gstNumber = null;
            } elseif (!preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/', $gstNumber)) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid GST number format"
                ]);
                return;
            }
        }

        try {
            $sql = "INSERT INTO customers
                    (business_id, customer_name, email, phone, address, gst_number)
                    VALUES
                    (:business_id, :customer_name, :email, :phone, :address, :gst_number)";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':customer_name' => $customerName,
                ':email' => $email,
                ':phone' => $phone,
                ':address' => $address,
                ':gst_number' => $gstNumber
            ]);

            $this->respond(201, [
                "success" => true,
                "message" => "Customer created successfully",
                "customer_id" => $this->conn->lastInsertId()
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Customer creation failed"
            ]);
        }
    }

    public function update($businessId, $customerId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (!is_array($data)) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid JSON data"
            ]);
            return;
        }

        try {
            $existing = $this->getCustomer($businessId, $customerId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Customer not found"
                ]);
                return;
            }

            $customerName = $data['customer_name'] ?? $existing['customer_name'];
            $email = array_key_exists('email', $data) ? $data['email'] : $existing['email'];
            $phone = array_key_exists('phone', $data) ? $data['phone'] : $existing['phone'];
            $address = array_key_exists('address', $data) ? $data['address'] : $existing['address'];
            $gstNumber = array_key_exists('gst_number', $data) ? $data['gst_number'] : $existing['gst_number'];

            if (
                !is_string($customerName) ||
                trim($customerName) === '' ||
                strlen(trim($customerName)) > 150
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Customer name must be between 1 and 150 characters"
                ]);
                return;
            }

            if (
                ($email !== null && (!is_string($email) || strlen($email) > 150)) ||
                ($phone !== null && (!is_string($phone) || strlen($phone) > 20)) ||
                ($address !== null && !is_string($address)) ||
                ($gstNumber !== null && (!is_string($gstNumber) || strlen($gstNumber) > 15))
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid email, phone, address, or GST number"
                ]);
                return;
            }

            if ($email !== null) {
                $email = trim($email);

                if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $this->respond(400, [
                        "success" => false,
                        "message" => "Invalid email address"
                    ]);
                    return;
                }

                if ($email === '') {
                    $email = null;
                }
            }

            if ($gstNumber !== null) {
                $gstNumber = strtoupper(trim($gstNumber));

                if ($gstNumber === '') {
                    $gstNumber = null;
                } elseif (!preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/', $gstNumber)) {
                    $this->respond(400, [
                        "success" => false,
                        "message" => "Invalid GST number format"
                    ]);
                    return;
                }
            }

            $sql = "UPDATE customers
                    SET customer_name = :customer_name,
                        email = :email,
                        phone = :phone,
                        address = :address,
                        gst_number = :gst_number
                    WHERE business_id = :business_id
                      AND id = :customer_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':customer_name' => trim($customerName),
                ':email' => $email,
                ':phone' => $phone,
                ':address' => $address,
                ':gst_number' => $gstNumber,
                ':business_id' => $businessId,
                ':customer_id' => $customerId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Customer updated successfully"
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Customer update failed"
            ]);
        }
    }

    public function destroy($businessId, $customerId)
    {
        try {
            $existing = $this->getCustomer($businessId, $customerId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Customer not found"
                ]);
                return;
            }

            $sql = "DELETE FROM customers
                    WHERE business_id = :business_id
                      AND id = :customer_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':customer_id' => $customerId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Customer deleted successfully"
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    "success" => false,
                    "message" => "Customer cannot be deleted because invoices are linked to this customer"
                ]);
            } else {
                $this->respond(500, [
                    "success" => false,
                    "message" => "Customer deletion failed"
                ]);
            }
        }
    }
}
