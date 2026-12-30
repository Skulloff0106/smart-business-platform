<?php

require_once __DIR__ . '/../../config/database.php';

class StockController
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

    // List current stock for a business
    public function index($businessId)
    {
        try {
            $sql = "SELECT s.id, s.business_id, s.product_id,
                           p.product_name, p.sku,
                           s.quantity, s.reorder_level, s.updated_at
                    FROM stock s
                    INNER JOIN products p
                        ON s.business_id = p.business_id
                       AND s.product_id = p.id
                    WHERE s.business_id = :business_id
                    ORDER BY p.product_name ASC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $stock = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($stock),
                "stock" => $stock
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve stock"
            ]);
        }
    }

    // Add or remove stock
    private function adjustStock($businessId, $userId, $movementType)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data['product_id'], $data['quantity']) ||
            !filter_var($data['product_id'], FILTER_VALIDATE_INT) ||
            !filter_var($data['quantity'], FILTER_VALIDATE_INT) ||
            $data['product_id'] <= 0 ||
            $data['quantity'] <= 0
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Valid product ID and positive quantity are required"
            ]);
            return;
        }

        $productId = (int) $data['product_id'];
        $quantity = (int) $data['quantity'];
        $reference = $data['reference'] ?? null;

        if (
            $reference !== null &&
            (!is_string($reference) || strlen($reference) > 255)
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Reference must be a string of at most 255 characters"
            ]);
            return;
        }

        try {
            $this->conn->beginTransaction();

            // Confirm that the product belongs to this business
            $productSql = "SELECT id
                           FROM products
                           WHERE business_id = :business_id
                             AND id = :product_id";

            $productStmt = $this->conn->prepare($productSql);
            $productStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            if (!$productStmt->fetch(PDO::FETCH_ASSOC)) {
                $this->conn->rollBack();

                $this->respond(404, [
                    "success" => false,
                    "message" => "Product not found in this business"
                ]);
                return;
            }

            // Create the stock row if it does not exist
            $insertStockSql = "INSERT INTO stock
                               (business_id, product_id, quantity)
                               VALUES (:business_id, :product_id, 0)
                               ON DUPLICATE KEY UPDATE id = id";

            $insertStockStmt = $this->conn->prepare($insertStockSql);
            $insertStockStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            // Lock the stock row to prevent concurrent update conflicts
            $stockSql = "SELECT quantity
                         FROM stock
                         WHERE business_id = :business_id
                           AND product_id = :product_id
                         FOR UPDATE";

            $stockStmt = $this->conn->prepare($stockSql);
            $stockStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            $currentStock = (int) $stockStmt->fetchColumn();

            if ($movementType === 'OUT' && $currentStock < $quantity) {
                $this->conn->rollBack();

                $this->respond(409, [
                    "success" => false,
                    "message" => "Insufficient stock",
                    "available_quantity" => $currentStock
                ]);
                return;
            }

            // Update the current stock quantity
            if ($movementType === 'IN') {
                $updateSql = "UPDATE stock
                              SET quantity = quantity + :quantity
                              WHERE business_id = :business_id
                                AND product_id = :product_id";
            } else {
                $updateSql = "UPDATE stock
                              SET quantity = quantity - :quantity
                              WHERE business_id = :business_id
                                AND product_id = :product_id
                                AND quantity >= :quantity";
            }

            $updateStmt = $this->conn->prepare($updateSql);
            $updateStmt->execute([
                ':quantity' => $quantity,
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            if ($updateStmt->rowCount() !== 1) {
                throw new RuntimeException("Stock quantity update failed");
            }

            // Record the stock movement
            $movementSql = "INSERT INTO stock_movements
                            (business_id, product_id, movement_type,
                             quantity, reference, created_by)
                            VALUES
                            (:business_id, :product_id, :movement_type,
                             :quantity, :reference, :created_by)";

            $movementStmt = $this->conn->prepare($movementSql);
            $movementStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId,
                ':movement_type' => $movementType,
                ':quantity' => $quantity,
                ':reference' => $reference,
                ':created_by' => $userId
            ]);

            // Read the updated quantity
            $finalStmt = $this->conn->prepare(
                "SELECT quantity FROM stock
                 WHERE business_id = :business_id
                   AND product_id = :product_id"
            );

            $finalStmt->execute([
                ':business_id' => $businessId,
                ':product_id' => $productId
            ]);

            $newQuantity = $finalStmt->fetchColumn();

            $this->conn->commit();

            $this->respond(200, [
                "success" => true,
                "message" => $movementType === 'IN'
                    ? "Stock added successfully"
                    : "Stock removed successfully",
                "product_id" => $productId,
                "movement_type" => $movementType,
                "quantity_changed" => $quantity,
                "current_quantity" => $newQuantity
            ]);

        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(500, [
                "success" => false,
                "message" => "Stock adjustment failed"
            ]);
        }
    }

    public function stockIn($businessId, $userId)
    {
        $this->adjustStock($businessId, $userId, 'IN');
    }

    public function stockOut($businessId, $userId)
    {
        $this->adjustStock($businessId, $userId, 'OUT');
    }

    // List stock movement history for a business
    public function movements($businessId)
    {
        try {
            $sql = "SELECT sm.id, sm.business_id, sm.product_id,
                           p.product_name, p.sku,
                           sm.movement_type, sm.quantity,
                           sm.reference, sm.created_by, sm.created_at
                    FROM stock_movements sm
                    INNER JOIN products p
                        ON sm.business_id = p.business_id
                       AND sm.product_id = p.id
                    WHERE sm.business_id = :business_id
                    ORDER BY sm.created_at DESC, sm.id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $movements = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($movements),
                "movements" => $movements
            ]);

        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve stock movements"
            ]);
        }
    }
}
