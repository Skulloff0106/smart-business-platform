<?php

require_once __DIR__ . '/../../config/database.php';

class InvoiceController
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

    public function index($businessId)
    {
        try {
            $sql = "SELECT i.id, i.business_id, i.customer_id, i.invoice_number,
                           i.invoice_date, i.due_date, i.subtotal, i.discount_amount,
                           i.taxable_amount, i.cgst_amount, i.sgst_amount,
                           i.igst_amount, i.total_amount, i.amount_paid, i.status,
                           GREATEST(i.total_amount - i.amount_paid, 0) AS outstanding_amount,
                           CASE
                             WHEN i.status = 'VOID' THEN 'VOID'
                             WHEN i.amount_paid >= i.total_amount THEN 'PAID'
                             WHEN i.due_date IS NOT NULL AND i.due_date < CURDATE() THEN 'OVERDUE'
                             WHEN i.amount_paid > 0 THEN 'PARTIALLY_PAID'
                             ELSE 'UNPAID'
                           END AS payment_status,
                           c.customer_name, i.notes, i.created_at
                    FROM invoices i
                    LEFT JOIN customers c
                      ON c.business_id = i.business_id AND c.id = i.customer_id
                    WHERE i.business_id = :business_id
                    ORDER BY i.id DESC";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':business_id' => $businessId]);

            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($invoices),
                "invoices" => $invoices
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve invoices"
            ]);
        }
    }

    public function show($businessId, $invoiceId)
    {
        try {
            $stmt = $this->conn->prepare(
                "SELECT i.*, c.customer_name, c.email, c.phone
                 FROM invoices i
                 LEFT JOIN customers c
                   ON c.business_id = i.business_id
                  AND c.id = i.customer_id
                 WHERE i.business_id = :business_id
                   AND i.id = :invoice_id"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);

            $invoice = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$invoice) {
                $this->respond(404, [
                    "success" => false,
                    "message" => "Invoice not found"
                ]);
                return;
            }

            $stmt = $this->conn->prepare(
                "SELECT id, product_id, product_name, sku, quantity,
                        unit_price, unit_cost, discount_amount,
                        taxable_amount, gst_rate, cgst_amount,
                        sgst_amount, igst_amount, line_total
                 FROM invoice_items
                 WHERE business_id = :business_id
                   AND invoice_id = :invoice_id
                 ORDER BY id ASC"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);

            $invoice['items'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "invoice" => $invoice
            ]);
        } catch (PDOException $e) {
            $this->respond(500, [
                "success" => false,
                "message" => "Unable to retrieve invoice"
            ]);
        }
    }

    public function payments($businessId, $invoiceId)
    {
        try {
            $stmt = $this->conn->prepare(
                "SELECT id, payment_method, amount, reference, payment_date, created_at
                 FROM invoice_payments
                 WHERE business_id = :business_id AND invoice_id = :invoice_id
                 ORDER BY payment_date DESC, id DESC"
            );
            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);
            $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $stmt = $this->conn->prepare(
                "SELECT total_amount, amount_paid, due_date,
                        GREATEST(total_amount - amount_paid, 0) AS outstanding_amount,
                        CASE
                          WHEN status = 'VOID' THEN 'VOID'
                          WHEN amount_paid >= total_amount THEN 'PAID'
                          WHEN due_date IS NOT NULL AND due_date < CURDATE() THEN 'OVERDUE'
                          WHEN amount_paid > 0 THEN 'PARTIALLY_PAID'
                          ELSE 'UNPAID'
                        END AS payment_status
                 FROM invoices
                 WHERE business_id = :business_id AND id = :invoice_id"
            );
            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);
            $invoice = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$invoice) {
                $this->respond(404, ["success" => false, "message" => "Invoice not found"]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "payments" => $payments,
                "summary" => $invoice
            ]);
        } catch (Throwable $e) {
            $this->respond(500, ["success" => false, "message" => "Unable to retrieve payment history"]);
        }
    }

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

        $gstType = $data['gst_type'] ?? null;
        $customerId = $data['customer_id'] ?? null;
        $notes = $data['notes'] ?? null;
        $dueDate = $data['due_date'] ?? null;
        $items = $data['items'] ?? null;

        if ($dueDate !== null) {
            $parsedDueDate = DateTime::createFromFormat('Y-m-d', (string)$dueDate);
            if (!$parsedDueDate || $parsedDueDate->format('Y-m-d') !== $dueDate) {
                $this->respond(400, ["success" => false, "message" => "due_date must use YYYY-MM-DD format"]);
                return;
            }
        } else {
            $dueDate = date('Y-m-d', strtotime('+30 days'));
        }

        if (!in_array($gstType, ['INTRA_STATE', 'INTER_STATE'], true)) {
            $this->respond(400, [
                "success" => false,
                "message" => "gst_type must be INTRA_STATE or INTER_STATE"
            ]);
            return;
        }

        if (
            $customerId !== null &&
            (!filter_var($customerId, FILTER_VALIDATE_INT) || (int) $customerId <= 0)
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid customer_id"
            ]);
            return;
        }

        if ($notes !== null && !is_string($notes)) {
            $this->respond(400, [
                "success" => false,
                "message" => "Notes must be a string"
            ]);
            return;
        }

        if (!is_array($items) || count($items) === 0) {
            $this->respond(400, [
                "success" => false,
                "message" => "At least one invoice item is required"
            ]);
            return;
        }

        $normalizedItems = [];
        $seenProducts = [];

        foreach ($items as $item) {
            if (
                !is_array($item) ||
                !isset($item['product_id'], $item['quantity'], $item['gst_rate']) ||
                !filter_var($item['product_id'], FILTER_VALIDATE_INT) ||
                !filter_var($item['quantity'], FILTER_VALIDATE_INT) ||
                !is_numeric($item['gst_rate'])
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Each item requires valid product_id, quantity and gst_rate"
                ]);
                return;
            }

            $productId = (int) $item['product_id'];
            $quantity = (int) $item['quantity'];
            $gstRate = (float) $item['gst_rate'];
            $discount = $item['discount_amount'] ?? 0;

            if (
                $productId <= 0 ||
                $quantity <= 0 ||
                $gstRate < 0 ||
                $gstRate > 100 ||
                !is_numeric($discount) ||
                (float) $discount < 0
            ) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Invalid product, quantity, GST rate or discount"
                ]);
                return;
            }

            if (isset($seenProducts[$productId])) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "A product can appear only once in an invoice"
                ]);
                return;
            }

            $seenProducts[$productId] = true;

            $normalizedItems[] = [
                'product_id' => $productId,
                'quantity' => $quantity,
                'gst_rate' => $gstRate,
                'discount_amount' => round((float) $discount, 2)
            ];
        }

        try {
            $this->conn->beginTransaction();

            if ($customerId !== null) {
                $stmt = $this->conn->prepare(
                    "SELECT id FROM customers
                     WHERE business_id = :business_id AND id = :customer_id"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':customer_id' => $customerId
                ]);

                if (!$stmt->fetch()) {
                    $this->conn->rollBack();
                    $this->respond(404, [
                        "success" => false,
                        "message" => "Customer not found in this business"
                    ]);
                    return;
                }
            }

            sort($normalizedItems);

            $invoiceItems = [];
            $subtotal = 0.00;
            $totalDiscount = 0.00;
            $taxableAmount = 0.00;
            $cgstTotal = 0.00;
            $sgstTotal = 0.00;
            $igstTotal = 0.00;
            $invoiceTotal = 0.00;

            foreach ($normalizedItems as $item) {
                $stmt = $this->conn->prepare(
                    "SELECT id, product_name, sku, cost_price, selling_price
                     FROM products
                     WHERE business_id = :business_id
                       AND id = :product_id
                     FOR UPDATE"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':product_id' => $item['product_id']
                ]);

                $product = $stmt->fetch(PDO::FETCH_ASSOC);

                if (!$product) {
                    throw new DomainException(
                        "Product " . $item['product_id'] . " not found in this business"
                    );
                }

                $stmt = $this->conn->prepare(
                    "INSERT INTO stock (business_id, product_id, quantity)
                     VALUES (:business_id, :product_id, 0)
                     ON DUPLICATE KEY UPDATE product_id = VALUES(product_id)"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':product_id' => $item['product_id']
                ]);

                $stmt = $this->conn->prepare(
                    "SELECT quantity FROM stock
                     WHERE business_id = :business_id
                       AND product_id = :product_id
                     FOR UPDATE"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':product_id' => $item['product_id']
                ]);

                $availableStock = (int) $stmt->fetchColumn();

                if ($availableStock < $item['quantity']) {
                    throw new DomainException(
                        "Insufficient stock for " . $product['product_name'] .
                        ". Available: " . $availableStock
                    );
                }

                $unitPrice = (float) $product['selling_price'];
                $unitCost = (float) $product['cost_price'];

                $lineSubtotal = round($unitPrice * $item['quantity'], 2);
                $discount = $item['discount_amount'];

                if ($discount > $lineSubtotal) {
                    throw new DomainException(
                        "Discount cannot exceed the product line subtotal"
                    );
                }

                $lineTaxable = round($lineSubtotal - $discount, 2);
                $lineTax = round($lineTaxable * $item['gst_rate'] / 100, 2);

                $cgst = 0.00;
                $sgst = 0.00;
                $igst = 0.00;

                if ($gstType === 'INTRA_STATE') {
                    $cgst = round($lineTax / 2, 2);
                    $sgst = round($lineTax - $cgst, 2);
                } else {
                    $igst = $lineTax;
                }

                $lineTotal = round($lineTaxable + $lineTax, 2);

                $subtotal += $lineSubtotal;
                $totalDiscount += $discount;
                $taxableAmount += $lineTaxable;
                $cgstTotal += $cgst;
                $sgstTotal += $sgst;
                $igstTotal += $igst;
                $invoiceTotal += $lineTotal;

                $invoiceItems[] = [
                    'product_id' => $item['product_id'],
                    'product_name' => $product['product_name'],
                    'sku' => $product['sku'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $unitPrice,
                    'unit_cost' => $unitCost,
                    'discount_amount' => $discount,
                    'taxable_amount' => $lineTaxable,
                    'gst_rate' => $item['gst_rate'],
                    'cgst_amount' => $cgst,
                    'sgst_amount' => $sgst,
                    'igst_amount' => $igst,
                    'line_total' => $lineTotal
                ];
            }

            $subtotal = round($subtotal, 2);
            $totalDiscount = round($totalDiscount, 2);
            $taxableAmount = round($taxableAmount, 2);
            $cgstTotal = round($cgstTotal, 2);
            $sgstTotal = round($sgstTotal, 2);
            $igstTotal = round($igstTotal, 2);
            $invoiceTotal = round($invoiceTotal, 2);

            $invoiceNumber = 'INV-' . $businessId . '-' .
                date('YmdHis') . '-' . strtoupper(bin2hex(random_bytes(3)));

            $stmt = $this->conn->prepare(
                "INSERT INTO invoices
                 (business_id, customer_id, invoice_number, invoice_date, due_date, subtotal,
                  discount_amount, taxable_amount, cgst_amount,
                  sgst_amount, igst_amount, total_amount, amount_paid,
                  status, notes, created_by)
                 VALUES
                 (:business_id, :customer_id, :invoice_number, NOW(), :due_date, :subtotal,
                  :discount_amount, :taxable_amount, :cgst_amount,
                  :sgst_amount, :igst_amount, :total_amount, 0,
                  'UNPAID', :notes, :created_by)"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':customer_id' => $customerId,
                ':invoice_number' => $invoiceNumber,
                ':due_date' => $dueDate,
                ':subtotal' => $subtotal,
                ':discount_amount' => $totalDiscount,
                ':taxable_amount' => $taxableAmount,
                ':cgst_amount' => $cgstTotal,
                ':sgst_amount' => $sgstTotal,
                ':igst_amount' => $igstTotal,
                ':total_amount' => $invoiceTotal,
                ':notes' => $notes,
                ':created_by' => $userId
            ]);

            $invoiceId = (int) $this->conn->lastInsertId();

            foreach ($invoiceItems as $item) {
                $stmt = $this->conn->prepare(
                    "INSERT INTO invoice_items
                     (business_id, invoice_id, product_id, product_name,
                      sku, quantity, unit_price, unit_cost, discount_amount,
                      taxable_amount, gst_rate, cgst_amount, sgst_amount,
                      igst_amount, line_total)
                     VALUES
                     (:business_id, :invoice_id, :product_id, :product_name,
                      :sku, :quantity, :unit_price, :unit_cost, :discount_amount,
                      :taxable_amount, :gst_rate, :cgst_amount, :sgst_amount,
                      :igst_amount, :line_total)"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':invoice_id' => $invoiceId,
                    ':product_id' => $item['product_id'],
                    ':product_name' => $item['product_name'],
                    ':sku' => $item['sku'],
                    ':quantity' => $item['quantity'],
                    ':unit_price' => $item['unit_price'],
                    ':unit_cost' => $item['unit_cost'],
                    ':discount_amount' => $item['discount_amount'],
                    ':taxable_amount' => $item['taxable_amount'],
                    ':gst_rate' => $item['gst_rate'],
                    ':cgst_amount' => $item['cgst_amount'],
                    ':sgst_amount' => $item['sgst_amount'],
                    ':igst_amount' => $item['igst_amount'],
                    ':line_total' => $item['line_total']
                ]);

                $stmt = $this->conn->prepare(
                    "UPDATE stock
                     SET quantity = quantity - :quantity
                     WHERE business_id = :business_id
                       AND product_id = :product_id
                       AND quantity >= :minimum_quantity"
                );

                $stmt->execute([
                    ':quantity' => $item['quantity'],
                    ':business_id' => $businessId,
                    ':product_id' => $item['product_id'],
                    ':minimum_quantity' => $item['quantity']
                ]);

                if ($stmt->rowCount() !== 1) {
                    throw new DomainException(
                        "Stock changed during invoice creation. Please retry."
                    );
                }

                $stmt = $this->conn->prepare(
                    "INSERT INTO stock_movements
                     (business_id, product_id, movement_type, quantity,
                      reference, created_by)
                     VALUES
                     (:business_id, :product_id, 'OUT', :quantity,
                      :reference, :created_by)"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':product_id' => $item['product_id'],
                    ':quantity' => $item['quantity'],
                    ':reference' => $invoiceNumber,
                    ':created_by' => $userId
                ]);
            }

            $this->conn->commit();

            $this->respond(201, [
                "success" => true,
                "message" => "Invoice created successfully",
                "invoice_id" => $invoiceId,
                "invoice_number" => $invoiceNumber,
                "subtotal" => $subtotal,
                "discount_amount" => $totalDiscount,
                "taxable_amount" => $taxableAmount,
                "cgst_amount" => $cgstTotal,
                "sgst_amount" => $sgstTotal,
                "igst_amount" => $igstTotal,
                "total_amount" => $invoiceTotal,
                "status" => "UNPAID"
            ]);
        } catch (DomainException $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(409, [
                "success" => false,
                "message" => $e->getMessage()
            ]);
        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(500, [
                "success" => false,
                "message" => "Invoice creation failed"
            ]);
        }
    }


    public function recordPayment($businessId, $invoiceId, $userId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data['payment_method'], $data['amount']) ||
            !is_string($data['payment_method']) ||
            !is_numeric($data['amount'])
        ) {
            $this->respond(400, [
                "success" => false,
                "message" => "Valid payment_method and amount are required"
            ]);
            return;
        }

        $method = strtoupper(trim($data['payment_method']));
        $allowedMethods = ['CASH', 'UPI', 'CARD'];
        $amount = round((float) $data['amount'], 2);
        $reference = $data['reference'] ?? null;

        if (!in_array($method, $allowedMethods, true) || $amount <= 0) {
            $this->respond(400, [
                "success" => false,
                "message" => "Invalid payment method or amount"
            ]);
            return;
        }

        if ($reference !== null && (!is_string($reference) || strlen($reference) > 255)) {
            $this->respond(400, [
                "success" => false,
                "message" => "Payment reference must be text of at most 255 characters"
            ]);
            return;
        }
        $reference = is_string($reference) ? trim($reference) : null;
        if ($reference === '') $reference = null;

        try {
            $this->conn->beginTransaction();

            $stmt = $this->conn->prepare(
                "SELECT total_amount, amount_paid, status
                 FROM invoices
                 WHERE business_id = :business_id
                   AND id = :invoice_id
                 FOR UPDATE"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);

            $invoice = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$invoice) {
                $this->conn->rollBack();
                $this->respond(404, [
                    "success" => false,
                    "message" => "Invoice not found"
                ]);
                return;
            }

            if ($invoice['status'] === 'VOID') {
                throw new DomainException("Cannot pay a void invoice");
            }

            $total = round((float) $invoice['total_amount'], 2);
            $paid = round((float) $invoice['amount_paid'], 2);
            $outstanding = round($total - $paid, 2);

            if ($amount > $outstanding) {
                throw new DomainException(
                    "Payment exceeds outstanding balance of " . number_format($outstanding, 2, '.', '')
                );
            }

            $newPaid = round($paid + $amount, 2);
            $newStatus = ($newPaid >= $total) ? 'PAID' : 'PARTIALLY_PAID';

            $stmt = $this->conn->prepare(
                "INSERT INTO invoice_payments
                 (business_id, invoice_id, payment_method, amount,
                  reference, created_by)
                 VALUES
                 (:business_id, :invoice_id, :payment_method, :amount,
                  :reference, :created_by)"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId,
                ':payment_method' => $method,
                ':amount' => $amount,
                ':reference' => $reference,
                ':created_by' => $userId
            ]);

            $paymentId = (int) $this->conn->lastInsertId();

            $stmt = $this->conn->prepare(
                "UPDATE invoices
                 SET amount_paid = :amount_paid,
                     status = :status
                 WHERE business_id = :business_id
                   AND id = :invoice_id"
            );

            $stmt->execute([
                ':amount_paid' => $newPaid,
                ':status' => $newStatus,
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);

            $this->conn->commit();

            $this->respond(201, [
                "success" => true,
                "message" => "Payment recorded successfully",
                "payment_id" => $paymentId,
                "invoice_id" => $invoiceId,
                "payment_amount" => $amount,
                "amount_paid" => $newPaid,
                "outstanding_amount" => round($total - $newPaid, 2),
                "status" => $newStatus
            ]);

        } catch (DomainException $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(409, [
                "success" => false,
                "message" => $e->getMessage()
            ]);

        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(500, [
                "success" => false,
                "message" => "Payment recording failed"
            ]);
        }
    }



    public function recordReturn($businessId, $invoiceId, $userId)
    {
        $data = json_decode(file_get_contents("php://input"), true);

        if (!is_array($data) || !isset($data['items']) ||
            !is_array($data['items']) || count($data['items']) === 0) {
            $this->respond(400, [
                "success" => false,
                "message" => "At least one return item is required"
            ]);
            return;
        }

        $reason = $data['reason'] ?? null;

        if ($reason !== null &&
            (!is_string($reason) || strlen($reason) > 255)) {
            $this->respond(400, [
                "success" => false,
                "message" => "Return reason must be a string of at most 255 characters"
            ]);
            return;
        }

        $items = [];
        $seen = [];

        foreach ($data['items'] as $item) {
            if (!is_array($item) ||
                !isset($item['invoice_item_id'], $item['quantity']) ||
                filter_var($item['invoice_item_id'], FILTER_VALIDATE_INT) === false ||
                filter_var($item['quantity'], FILTER_VALIDATE_INT) === false ||
                (int)$item['invoice_item_id'] <= 0 ||
                (int)$item['quantity'] <= 0) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Each item requires a valid invoice_item_id and positive integer quantity"
                ]);
                return;
            }

            $itemId = (int)$item['invoice_item_id'];

            if (isset($seen[$itemId])) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "Duplicate invoice items are not allowed"
                ]);
                return;
            }

            $seen[$itemId] = true;

            $restock = $item['restock'] ?? true;

            if (!is_bool($restock)) {
                $this->respond(400, [
                    "success" => false,
                    "message" => "restock must be true or false"
                ]);
                return;
            }

            $items[] = [
                'invoice_item_id' => $itemId,
                'quantity' => (int)$item['quantity'],
                'restock' => $restock
            ];
        }

        try {
            $this->conn->beginTransaction();

            // Lock the invoice to serialize returns for this invoice.
            $stmt = $this->conn->prepare(
                "SELECT id, status
                 FROM invoices
                 WHERE business_id = :business_id
                   AND id = :invoice_id
                 FOR UPDATE"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId
            ]);

            $invoice = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$invoice) {
                throw new DomainException("Invoice not found");
            }

            if ($invoice['status'] === 'VOID') {
                throw new DomainException("Cannot return items from a void invoice");
            }

            // Generate a unique return number.
            $returnNumber = 'RET-' . $businessId . '-' .
                date('YmdHis') . '-' . strtoupper(bin2hex(random_bytes(3)));

            $processedItems = [];
            $totalRefund = 0.00;

            foreach ($items as $item) {
                $stmt = $this->conn->prepare(
                    "SELECT id, product_id, quantity, line_total
                     FROM invoice_items
                     WHERE business_id = :business_id
                       AND invoice_id = :invoice_id
                       AND id = :item_id
                     FOR UPDATE"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':invoice_id' => $invoiceId,
                    ':item_id' => $item['invoice_item_id']
                ]);

                $invoiceItem = $stmt->fetch(PDO::FETCH_ASSOC);

                if (!$invoiceItem) {
                    throw new DomainException(
                        "Invoice item " . $item['invoice_item_id'] . " not found"
                    );
                }

                // Calculate quantities and refund amounts already returned.
                $stmt = $this->conn->prepare(
                    "SELECT
                        COALESCE(SUM(quantity), 0) AS returned_quantity,
                        COALESCE(SUM(refund_amount), 0) AS returned_refund
                     FROM sales_return_items
                     WHERE business_id = :business_id
                       AND invoice_item_id = :item_id"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':item_id' => $item['invoice_item_id']
                ]);

                $previous = $stmt->fetch(PDO::FETCH_ASSOC);

                $soldQuantity = (int)$invoiceItem['quantity'];
                $returnedQuantity = (int)$previous['returned_quantity'];
                $returnQuantity = $item['quantity'];
                $remainingQuantity = $soldQuantity - $returnedQuantity;

                if ($returnQuantity > $remainingQuantity) {
                    throw new DomainException(
                        "Return quantity exceeds remaining eligible quantity for invoice item " .
                        $item['invoice_item_id']
                    );
                }

                $lineTotal = round((float)$invoiceItem['line_total'], 2);
                $previousRefund = round((float)$previous['returned_refund'], 2);
                $remainingRefund = round($lineTotal - $previousRefund, 2);

                if ($returnQuantity === $remainingQuantity) {
                    $refund = $remainingRefund;
                } else {
                    $refund = round(
                        ($lineTotal / $soldQuantity) * $returnQuantity,
                        2
                    );
                    $refund = min($refund, $remainingRefund);
                }

                $totalRefund = round($totalRefund + $refund, 2);

                $processedItems[] = [
                    'invoice_item_id' => $item['invoice_item_id'],
                    'product_id' => (int)$invoiceItem['product_id'],
                    'quantity' => $returnQuantity,
                    'refund_amount' => $refund,
                    'restock' => $item['restock']
                ];
            }

            // Create the return record.
            $stmt = $this->conn->prepare(
                "INSERT INTO sales_returns
                 (business_id, invoice_id, return_number, reason,
                  refund_amount, created_by)
                 VALUES
                 (:business_id, :invoice_id, :return_number, :reason,
                  :refund_amount, :created_by)"
            );

            $stmt->execute([
                ':business_id' => $businessId,
                ':invoice_id' => $invoiceId,
                ':return_number' => $returnNumber,
                ':reason' => $reason,
                ':refund_amount' => $totalRefund,
                ':created_by' => $userId
            ]);

            $returnId = (int)$this->conn->lastInsertId();

            foreach ($processedItems as $item) {
                $stmt = $this->conn->prepare(
                    "INSERT INTO sales_return_items
                     (business_id, return_id, invoice_item_id,
                      product_id, quantity, refund_amount, restock)
                     VALUES
                     (:business_id, :return_id, :invoice_item_id,
                      :product_id, :quantity, :refund_amount, :restock)"
                );

                $stmt->execute([
                    ':business_id' => $businessId,
                    ':return_id' => $returnId,
                    ':invoice_item_id' => $item['invoice_item_id'],
                    ':product_id' => $item['product_id'],
                    ':quantity' => $item['quantity'],
                    ':refund_amount' => $item['refund_amount'],
                    ':restock' => $item['restock'] ? 1 : 0
                ]);

                if ($item['restock']) {
                    $stmt = $this->conn->prepare(
                        "INSERT INTO stock
                         (business_id, product_id, quantity)
                         VALUES (:business_id, :product_id, :quantity)
                         ON DUPLICATE KEY UPDATE
                         quantity = quantity + VALUES(quantity)"
                    );

                    $stmt->execute([
                        ':business_id' => $businessId,
                        ':product_id' => $item['product_id'],
                        ':quantity' => $item['quantity']
                    ]);

                    $stmt = $this->conn->prepare(
                        "INSERT INTO stock_movements
                         (business_id, product_id, movement_type,
                          quantity, reference, created_by)
                         VALUES
                         (:business_id, :product_id, 'IN',
                          :quantity, :reference, :created_by)"
                    );

                    $stmt->execute([
                        ':business_id' => $businessId,
                        ':product_id' => $item['product_id'],
                        ':quantity' => $item['quantity'],
                        ':reference' => $returnNumber,
                        ':created_by' => $userId
                    ]);
                }
            }

            $this->conn->commit();

            $this->respond(201, [
                "success" => true,
                "message" => "Sales return recorded successfully",
                "return_id" => $returnId,
                "return_number" => $returnNumber,
                "invoice_id" => $invoiceId,
                "refund_amount" => $totalRefund,
                "items" => $processedItems
            ]);

        } catch (DomainException $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $status = $e->getMessage() === "Invoice not found" ? 404 : 409;

            $this->respond($status, [
                "success" => false,
                "message" => $e->getMessage()
            ]);

        } catch (Throwable $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            $this->respond(500, [
                "success" => false,
                "message" => "Sales return recording failed"
            ]);
        }
    }

}
