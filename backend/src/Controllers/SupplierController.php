<?php

require_once __DIR__ . '/../../config/database.php';

class SupplierController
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

    private function getSupplier($businessId, $supplierId)
    {
        $sql = "SELECT id, business_id, supplier_name, email, phone,
                       address, created_at, updated_at
                FROM suppliers
                WHERE business_id = :business_id
                  AND id = :supplier_id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':business_id' => $businessId,
            ':supplier_id' => $supplierId
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // List all suppliers belonging to a business
    public function index($businessId)
    {
        try {
            $sql = "SELECT id, business_id, supplier_name, email,
                           phone, address, created_at, updated_at
                    FROM suppliers
                    WHERE business_id = :business_id
                    ORDER BY id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $suppliers = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($suppliers),
                "suppliers" => $suppliers
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve suppliers"
            ]);
        }
    }

    // Get one supplier belonging to a business
    public function show($businessId, $supplierId)
    {
        try {
            $supplier = $this->getSupplier($businessId, $supplierId);

            if (!$supplier) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Supplier not found"
                ]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "supplier" => $supplier
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve supplier"
            ]);
        }
    }

    // Create a new supplier
    public function store($businessId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data['supplier_name']) ||
            !is_string($data['supplier_name'])
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "A valid supplier name is required"
            ]);
            return;
        }

        $supplierName = trim($data['supplier_name']);

        if ($supplierName === '' || strlen($supplierName) > 150) {
            $this->respond(400, [
                "success" => false,
                "message" => "Supplier name must be between 1 and 150 characters"
            ]);
            return;
        }

        $email = $data['email'] ?? null;
        $phone = $data['phone'] ?? null;
        $address = $data['address'] ?? null;

        if (
            ($email !== null && (!is_string($email) || strlen($email) > 150)) ||
            ($phone !== null && (!is_string($phone) || strlen($phone) > 20)) ||
            ($address !== null && !is_string($address))
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid email, phone, or address"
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

        try {
            $sql = "INSERT INTO suppliers
                    (business_id, supplier_name, email, phone, address)
                    VALUES
                    (:business_id, :supplier_name, :email, :phone, :address)";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':supplier_name' => $supplierName,
                ':email' => $email,
                ':phone' => $phone,
                ':address' => $address
            ]);

            $this->respond(201, [
                "success" => true,
                "message" => "Supplier created successfully",
                "supplier_id" => $this->conn->lastInsertId()
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Supplier creation failed"
            ]);
        }
    }

    // Update an existing supplier
    public function update($businessId, $supplierId)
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
            $existing = $this->getSupplier($businessId, $supplierId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Supplier not found"
                ]);
                return;
            }

            $supplierName = $data['supplier_name'] ?? $existing['supplier_name'];
            $email = array_key_exists('email', $data)
                ? $data['email'] : $existing['email'];
            $phone = array_key_exists('phone', $data)
                ? $data['phone'] : $existing['phone'];
            $address = array_key_exists('address', $data)
                ? $data['address'] : $existing['address'];

            if (
                !is_string($supplierName) ||
                trim($supplierName) === '' ||
                strlen(trim($supplierName)) > 150
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Supplier name must be between 1 and 150 characters"
                ]);
                return;
            }

            if (
                ($email !== null && (!is_string($email) || strlen($email) > 150)) ||
                ($phone !== null && (!is_string($phone) || strlen($phone) > 20)) ||
                ($address !== null && !is_string($address))
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid email, phone, or address"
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

            $sql = "UPDATE suppliers
                    SET supplier_name = :supplier_name,
                        email = :email,
                        phone = :phone,
                        address = :address
                    WHERE business_id = :business_id
                      AND id = :supplier_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':supplier_name' => trim($supplierName),
                ':email' => $email,
                ':phone' => $phone,
                ':address' => $address,
                ':business_id' => $businessId,
                ':supplier_id' => $supplierId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Supplier updated successfully"
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Supplier update failed"
            ]);
        }
    }

    // Delete a supplier belonging to a business
    public function destroy($businessId, $supplierId)
    {
        try {
            $existing = $this->getSupplier($businessId, $supplierId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Supplier not found"
                ]);
                return;
            }

            $sql = "DELETE FROM suppliers
                    WHERE business_id = :business_id
                      AND id = :supplier_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':supplier_id' => $supplierId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Supplier deleted successfully"
            ]);

        } catch (PDOException $e) {
            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    "success" => false,
                    "message" => "Supplier cannot be deleted because products are linked to it"
                ]);
            } else {
                $this->respond(500, [
                    "success" => false,
                    "message" => "Supplier deletion failed"
                ]);
            }
        }
    }
}
