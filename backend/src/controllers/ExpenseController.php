<?php

require_once __DIR__ . '/../../config/database.php';

class ExpenseController
{
    private $conn;

    private const PAYMENT_METHODS = [
        'CASH',
        'CARD',
        'UPI',
        'BANK_TRANSFER',
        'OTHER'
    ];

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

    private function getExpense($businessId, $expenseId)
    {
        $sql = "SELECT id, business_id, category, description, amount,
                       expense_date, payment_method, reference,
                       created_by, created_at, updated_at
                FROM expenses
                WHERE business_id = :business_id
                  AND id = :expense_id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':business_id' => $businessId,
            ':expense_id' => $expenseId
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    private function validateData($data, $existing = null)
    {
        $category = $data['category'] ?? ($existing['category'] ?? null);
        $description = $data['description'] ?? ($existing['description'] ?? null);
        $amount = $data['amount'] ?? ($existing['amount'] ?? null);
        $expenseDate = $data['expense_date'] ?? ($existing['expense_date'] ?? null);
        $paymentMethod = $data['payment_method']
            ?? ($existing['payment_method'] ?? 'CASH');
        $reference = array_key_exists('reference', $data)
            ? $data['reference']
            : ($existing['reference'] ?? null);

        if (
            !is_string($category) ||
            trim($category) === '' ||
            strlen(trim($category)) > 100
        ) {
            return [false, "Category must be between 1 and 100 characters"];
        }

        if (
            !is_string($description) ||
            trim($description) === '' ||
            strlen(trim($description)) > 255
        ) {
            return [false, "Description must be between 1 and 255 characters"];
        }

        if (
            !is_numeric($amount) ||
            !is_finite((float) $amount) ||
            (float) $amount <= 0 ||
            (float) $amount > 999999999999.99
        ) {
            return [false, "Amount must be a positive valid number"];
        }

        if (
            !is_string($expenseDate) ||
            !preg_match('/^\d{4}-\d{2}-\d{2}$/', $expenseDate)
        ) {
            return [false, "Expense date must use YYYY-MM-DD format"];
        }

        $date = DateTime::createFromFormat('!Y-m-d', $expenseDate);

        if (!$date || $date->format('Y-m-d') !== $expenseDate) {
            return [false, "Invalid expense date"];
        }

        if (
            !is_string($paymentMethod) ||
            !in_array($paymentMethod, self::PAYMENT_METHODS, true)
        ) {
            return [false, "Invalid payment method"];
        }

        if (
            $reference !== null &&
            (!is_string($reference) || strlen($reference) > 255)
        ) {
            return [false, "Reference must not exceed 255 characters"];
        }

        return [true, [
            'category' => trim($category),
            'description' => trim($description),
            'amount' => number_format((float) $amount, 2, '.', ''),
            'expense_date' => $expenseDate,
            'payment_method' => $paymentMethod,
            'reference' => $reference !== null && trim($reference) === ''
                ? null
                : $reference
        ]];
    }

    // List expenses for a business
    public function index($businessId)
    {
        try {
            $sql = "SELECT id, business_id, category, description, amount,
                           expense_date, payment_method, reference,
                           created_by, created_at, updated_at
                    FROM expenses
                    WHERE business_id = :business_id
                    ORDER BY expense_date DESC, id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $expenses = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($expenses),
                "expenses" => $expenses
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve expenses"
            ]);
        }
    }

    // Show one expense belonging to a business
    public function show($businessId, $expenseId)
    {
        try {
            $expense = $this->getExpense($businessId, $expenseId);

            if (!$expense) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Expense not found"
                ]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "expense" => $expense
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve expense"
            ]);
        }
    }

    // Create a new expense
    public function store($businessId, $userId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (!is_array($data)) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid JSON data"
            ]);
            return;
        }

        [$valid, $result] = $this->validateData($data);

        if (!$valid) {
            $this->respond(400, [
                "success" => false,
                "message" => $result
            ]);
            return;
        }

        try {
            $sql = "INSERT INTO expenses
                    (business_id, category, description, amount,
                     expense_date, payment_method, reference, created_by)
                    VALUES
                    (:business_id, :category, :description, :amount,
                     :expense_date, :payment_method, :reference, :created_by)";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':category' => $result['category'],
                ':description' => $result['description'],
                ':amount' => $result['amount'],
                ':expense_date' => $result['expense_date'],
                ':payment_method' => $result['payment_method'],
                ':reference' => $result['reference'],
                ':created_by' => $userId
            ]);

            $this->respond(201, [
                "success" => true,
                "message" => "Expense created successfully",
                "expense_id" => $this->conn->lastInsertId()
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Expense creation failed"
            ]);
        }
    }

    // Update an existing expense
    public function update($businessId, $expenseId)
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
            $existing = $this->getExpense($businessId, $expenseId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Expense not found"
                ]);
                return;
            }

            [$valid, $result] = $this->validateData($data, $existing);

            if (!$valid) {
                $this->respond(400, [
                    "success" => false,
                    "message" => $result
                ]);
                return;
            }

            $sql = "UPDATE expenses
                    SET category = :category,
                        description = :description,
                        amount = :amount,
                        expense_date = :expense_date,
                        payment_method = :payment_method,
                        reference = :reference
                    WHERE business_id = :business_id
                      AND id = :expense_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':category' => $result['category'],
                ':description' => $result['description'],
                ':amount' => $result['amount'],
                ':expense_date' => $result['expense_date'],
                ':payment_method' => $result['payment_method'],
                ':reference' => $result['reference'],
                ':business_id' => $businessId,
                ':expense_id' => $expenseId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Expense updated successfully"
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Expense update failed"
            ]);
        }
    }

    // Delete an expense belonging to a business
    public function destroy($businessId, $expenseId)
    {
        try {
            $existing = $this->getExpense($businessId, $expenseId);

            if (!$existing) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Expense not found"
                ]);
                return;
            }

            $sql = "DELETE FROM expenses
                    WHERE business_id = :business_id
                      AND id = :expense_id";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':business_id' => $businessId,
                ':expense_id' => $expenseId
            ]);

            $this->respond(200, [
                "success" => true,
                "message" => "Expense deleted successfully"
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Expense deletion failed"
            ]);
        }
    }
}
