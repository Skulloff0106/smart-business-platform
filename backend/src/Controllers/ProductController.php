<?php

require_once __DIR__ . '/../../config/database.php';

class ProductController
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

    private function getProduct($businessId, $productId)
    {
        $sql = "SELECT p.id, p.business_id, p.supplier_id,
                       p.product_name, p.sku, p.category,
                       p.cost_price, p.selling_price,
                       s.supplier_name
                FROM products p
                LEFT JOIN suppliers s
                    ON p.business_id = s.business_id
                   AND p.supplier_id = s.id
                WHERE p.business_id = :business_id
                  AND p.id = :product_id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':business_id' => $businessId,
            ':product_id' => $productId
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // List all products belonging to a business
    public function index($businessId)
    {
        try {
            $sql = "SELECT p.id, p.business_id, p.supplier_id,
                           p.product_name, p.sku, p.category,
                           p.cost_price, p.selling_price,
                           s.supplier_name
                    FROM products p
                    LEFT JOIN suppliers s
                        ON p.business_id = s.business_id
                       AND p.supplier_id = s.id
                    WHERE p.business_id = :business_id
                    ORDER BY p.id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($products),
                "products" => $products
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve products"
            ]);
        }
    }

    // Get one product belonging to a business
    public function show($businessId, $productId)
    {
        try {
            $product = $this->getProduct($businessId, $productId);

            if (!$product) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Product not found"
                ]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "product" => $product
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve product"
            ]);
        }
    }

    // Create a new product
    public function store($businessId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data['product_name'], $data['sku']) ||
            !is_string($data['product_name']) ||
            !is_string($data['sku'])
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Valid product name and SKU are required"
            ]);
            return;
        }

        $productName = trim($data['product_name']);
        $sku = trim($data['sku']);

        if ($productName === '' || $sku === '') {
            $this->respond(400, [
                "success" => false,
                "message" => "Product name and SKU cannot be empty"
            ]);
            return;
        }

        $supplierId = $data['supplier_id'] ?? null;
        $category = $data['category'] ?? null;
        $costPrice = $data['cost_price'] ?? 0;
        $sellingPrice = $data['selling_price'] ?? 0;
        $reorderLevel = $data['reorder_level'] ?? 0;

        if (
            filter_var($reorderLevel, FILTER_VALIDATE_INT) === false ||
            (int) $reorderLevel < 0
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Reorder level must be a non-negative integer"
            ]);
            return;
        }

        $reorderLevel = (int) $reorderLevel;

        if (
            !is_numeric($costPrice) ||
            !is_numeric($sellingPrice) ||
            $costPrice < 0 ||
            $sellingPrice < 0
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Prices must be valid non-negative numbers"
            ]);
            return;
        }

        if (
            $supplierId !== null &&
            (!filter_var($supplierId, FILTER_VALIDATE_INT) || $supplierId <= 0)
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid supplier ID"
            ]);
            return;
        }

        try {
            $sql = "INSERT INTO products
                    (business_id, supplier_id, product_name, sku,
                     category, cost_price, selling_price)
                    VALUES
                    (:business_id, :supplier_id, :product_name, :sku,
                     :category, :cost_price, :selling_price)";

            $this->conn->beginTransaction();

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':supplier_id' => $supplierId,
                ':product_name' => $productName,
                ':sku' => $sku,
                ':category' => $category,
                ':cost_price' => $costPrice,
                ':selling_price' => $sellingPrice
            ]);

            $productId = (int) $this->conn->lastInsertId();

            $stockStmt = $this->conn->prepare(
                "INSERT INTO stock
                    (business_id, product_id, quantity, reorder_level)
                 VALUES
                    (:business_id, :product_id, 0, :reorder_level)"
            );

            $stockStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId,
                ':reorder_level' => $reorderLevel
            ]);

            $this->conn->commit();

            $this->respond(201, [
                "success" => true,
                "message" => "Product created successfully",
                "product_id" => $productId
            ]);

        } catch (PDOException $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    "success" => false,
                    "message" => "SKU already exists or supplier is invalid"
                ]);
            } else {
                $this->respond(500, [
                    "success" => false,
                    "message" => "Product creation failed"
                ]);
            }
        }
    }

    // Update an existing product
    public function update($businessId, $productId)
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
            $existing = $this->getProduct($businessId, $productId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Product not found"
                ]);
                return;
            }

            $productName = $data['product_name'] ?? $existing['product_name'];
            $sku = $data['sku'] ?? $existing['sku'];
            $category = $data['category'] ?? $existing['category'];
            $supplierId = array_key_exists('supplier_id', $data)
                ? $data['supplier_id']
                : $existing['supplier_id'];
            $costPrice = $data['cost_price'] ?? $existing['cost_price'];
            $sellingPrice = $data['selling_price'] ?? $existing['selling_price'];

            if (
                !is_string($productName) ||
                !is_string($sku) ||
                trim($productName) === '' ||
                trim($sku) === ''
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Product name and SKU cannot be empty"
                ]);
                return;
            }

            if (
                !is_numeric($costPrice) ||
                !is_numeric($sellingPrice) ||
                $costPrice < 0 ||
                $sellingPrice < 0
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Prices must be valid non-negative numbers"
                ]);
                return;
            }

            if (
                $supplierId !== null &&
                (!filter_var($supplierId, FILTER_VALIDATE_INT) || $supplierId <= 0)
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid supplier ID"
                ]);
                return;
            }

            $sql = "UPDATE products
                    SET supplier_id = :supplier_id,
                        product_name = :product_name,
                        sku = :sku,
                        category = :category,
                        cost_price = :cost_price,
                        selling_price = :selling_price
                    WHERE business_id = :business_id
                      AND id = :product_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':supplier_id' => $supplierId,
                ':product_name' => trim($productName),
                ':sku' => trim($sku),
                ':category' => $category,
                ':cost_price' => $costPrice,
                ':selling_price' => $sellingPrice,
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Product updated successfully"
            ]);

        } catch (PDOException $e) {
            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    "success" => false,
                    "message" => "SKU already exists or supplier is invalid"
                ]);
            } else {
                $this->respond(500, [
                    "success" => false,
                    "message" => "Product update failed"
                ]);
            }
        }
    }

    // Delete a product belonging to a business
    public function destroy($businessId, $productId)
    {
        try {
            $existing = $this->getProduct($businessId, $productId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Product not found"
                ]);
                return;
            }

            $sql = "DELETE FROM products
                    WHERE business_id = :business_id
                      AND id = :product_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Product deleted successfully"
            ]);

        } catch (PDOException $e) {
            if ($e->getCode() == '23000') {
                $this->respond(409, [
                    "success" => false,
                    "message" => "Product cannot be deleted because it has stock movement history"
                ]);
            } else {
                $this->respond(500, [
                    "success" => false,
                    "message" => "Product deletion failed"
                ]);
            }
        }
    }
}
