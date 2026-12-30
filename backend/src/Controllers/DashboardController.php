<?php

require_once __DIR__ . '/../../config/database.php';

class DashboardController
{
    private PDO $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    public function index(int $businessId): void
    {
        try {
            $startDate = date('Y-01-01');
            $endDate = date('Y-m-d');

            $stmt = $this->conn->prepare("
                SELECT COALESCE(SUM(total_amount), 0)
                FROM invoices
                WHERE business_id = ?
                  AND status != 'VOID'
                  AND invoice_date BETWEEN ? AND ?
            ");
            $stmt->execute([$businessId, $startDate, $endDate . ' 23:59:59']);
            $grossSales = (float) $stmt->fetchColumn();

            $stmt = $this->conn->prepare("
                SELECT COALESCE(SUM(sr.refund_amount), 0)
                FROM sales_returns sr
                INNER JOIN invoices i
                    ON i.business_id = sr.business_id
                    AND i.id = sr.invoice_id
                WHERE sr.business_id = ?
                  AND sr.return_date BETWEEN ? AND ?
                  AND i.status != 'VOID'
            ");
            $stmt->execute([$businessId, $startDate, $endDate . ' 23:59:59']);
            $returns = (float) $stmt->fetchColumn();

            $revenue = $grossSales - $returns;

            $stmt = $this->conn->prepare("
                SELECT COALESCE(SUM(amount), 0)
                FROM expenses
                WHERE business_id = ?
                  AND expense_date BETWEEN ? AND ?
            ");
            $stmt->execute([$businessId, $startDate, $endDate]);
            $totalExpenses = (float) $stmt->fetchColumn();

            $stmt = $this->conn->prepare("
                SELECT COALESCE(SUM(
                    ii.unit_cost * GREATEST(
                        ii.quantity - COALESCE(ri.returned_quantity, 0),
                        0
                    )
                ), 0)
                FROM invoice_items ii
                INNER JOIN invoices i
                    ON i.business_id = ii.business_id
                    AND i.id = ii.invoice_id
                LEFT JOIN (
                    SELECT business_id, invoice_item_id,
                           SUM(quantity) AS returned_quantity
                    FROM sales_return_items
                    WHERE restock = TRUE
                    GROUP BY business_id, invoice_item_id
                ) ri
                    ON ri.business_id = ii.business_id
                    AND ri.invoice_item_id = ii.id
                WHERE i.business_id = ?
                  AND i.status != 'VOID'
                  AND i.invoice_date BETWEEN ? AND ?
            ");
            $stmt->execute([$businessId, $startDate, $endDate . ' 23:59:59']);
            $cogs = (float) $stmt->fetchColumn();

            $profit = $revenue - $cogs - $totalExpenses;
            $margin = $revenue > 0 ? $profit / $revenue : 0;

            $stmt = $this->conn->prepare("
                SELECT COALESCE(SUM(s.quantity * p.cost_price), 0)
                FROM stock s
                INNER JOIN products p
                    ON p.business_id = s.business_id
                    AND p.id = s.product_id
                WHERE s.business_id = ?
            ");
            $stmt->execute([$businessId]);
            $inventoryValue = (float) $stmt->fetchColumn();

            $stmt = $this->conn->prepare("
                SELECT COUNT(*)
                FROM stock
                WHERE business_id = ?
                  AND quantity <= reorder_level
            ");
            $stmt->execute([$businessId]);
            $lowStockCount = (int) $stmt->fetchColumn();

            $stmt = $this->conn->prepare("
                SELECT
                    DATE_FORMAT(invoice_date, '%Y-%m') AS month_key,
                    COALESCE(SUM(total_amount), 0) AS revenue
                FROM invoices
                WHERE business_id = ?
                  AND status != 'VOID'
                  AND invoice_date BETWEEN ? AND ?
                GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
            ");
            $stmt->execute([$businessId, $startDate, $endDate . ' 23:59:59']);
            $salesRows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $salesByMonth = [];
            foreach ($salesRows as $row) {
                $salesByMonth[$row['month_key']] = (float) $row['revenue'];
            }

            $stmt = $this->conn->prepare("
                SELECT DATE_FORMAT(expense_date, '%Y-%m') AS month_key,
                       COALESCE(SUM(amount), 0) AS expenses
                FROM expenses
                WHERE business_id = ?
                  AND expense_date BETWEEN ? AND ?
                GROUP BY DATE_FORMAT(expense_date, '%Y-%m')
            ");
            $stmt->execute([$businessId, $startDate, $endDate]);
            $expenseRows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $expensesByMonth = [];
            foreach ($expenseRows as $row) {
                $expensesByMonth[$row['month_key']] = (float) $row['expenses'];
            }

            $series = [];
            for ($month = 1; $month <= (int) date('n'); $month++) {
                $key = date('Y') . '-' . str_pad((string) $month, 2, '0', STR_PAD_LEFT);
                $series[] = [
                    'month' => date('M', mktime(0, 0, 0, $month, 1)),
                    'revenue' => ($salesByMonth[$key] ?? 0),
                    'expenses' => ($expensesByMonth[$key] ?? 0)
                ];
            }

            $stmt = $this->conn->prepare("
                SELECT category, COALESCE(SUM(amount), 0) AS amount
                FROM expenses
                WHERE business_id = ?
                  AND expense_date BETWEEN ? AND ?
                GROUP BY category
                ORDER BY amount DESC
            ");
            $stmt->execute([$businessId, $startDate, $endDate]);
            $expenseByCategory = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $stmt = $this->conn->prepare("
                SELECT p.product_name AS name,
                       s.quantity AS stock,
                       s.reorder_level AS reorderLevel
                FROM stock s
                INNER JOIN products p
                    ON p.business_id = s.business_id
                    AND p.id = s.product_id
                WHERE s.business_id = ?
                ORDER BY s.quantity ASC
                LIMIT 10
            ");
            $stmt->execute([$businessId]);
            $stock = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                'success' => true,
                'kpis' => [
                    'revenue' => $revenue,
                    'expenses' => $totalExpenses,
                    'profit' => $profit,
                    'margin' => $margin,
                    'inventoryValue' => $inventoryValue,
                    'lowStockCount' => $lowStockCount
                ],
                'series' => $series,
                'expenseByCategory' => $expenseByCategory,
                'stock' => $stock
            ]);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->respond(500, [
                'success' => false,
                'message' => 'Unable to load dashboard'
            ]);
        }
    }

    private function respond(int $statusCode, array $data): void
    {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        echo json_encode($data);
    }
}
