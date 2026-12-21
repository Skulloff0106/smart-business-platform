<?php

require_once __DIR__ . '/../../config/database.php';

class ReportController
{
    private PDO $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    private function respond(int $statusCode, array $data): void
    {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        echo json_encode($data);
    }

    /**
     * Validate optional date filters.
     */
    private function getDateFilters(): array
    {
        $startDate = $_GET['start_date'] ?? null;
        $endDate = $_GET['end_date'] ?? null;

        foreach ([
            'start_date' => $startDate,
            'end_date' => $endDate
        ] as $name => $date) {

            if ($date !== null) {
                if (!is_string($date)) {
                    throw new InvalidArgumentException(
                        "$name must use YYYY-MM-DD format"
                    );
                }

                $parsed = DateTime::createFromFormat('!Y-m-d', $date);

                if (
                    !$parsed ||
                    $parsed->format('Y-m-d') !== $date
                ) {
                    throw new InvalidArgumentException(
                        "$name must use YYYY-MM-DD format"
                    );
                }
            }
        }

        if (
            $startDate !== null &&
            $endDate !== null &&
            $startDate > $endDate
        ) {
            throw new InvalidArgumentException(
                "start_date cannot be after end_date"
            );
        }

        return [$startDate, $endDate];
    }

    /**
     * Build reusable date conditions.
     */
    private function getDateConditions(
        string $column,
        ?string $startDate,
        ?string $endDate
    ): array {
        $conditions = [];
        $params = [];

        if ($startDate !== null) {
            $conditions[] = "$column >= ?";
            $params[] = $startDate . ' 00:00:00';
        }

        if ($endDate !== null) {
            $conditions[] = "$column <= ?";
            $params[] = $endDate . ' 23:59:59';
        }

        return [$conditions, $params];
    }

    /**
     * Sales history report.
     */
    public function sales(int $businessId): void
    {
        try {
            [$startDate, $endDate] = $this->getDateFilters();

            [$conditions, $params] = $this->getDateConditions(
                'i.invoice_date',
                $startDate,
                $endDate
            );

            $where = 'i.business_id = ? AND i.status != ?';

            $queryParams = [
                $businessId,
                'VOID'
            ];

            if (!empty($conditions)) {
                $where .= ' AND ' . implode(' AND ', $conditions);

                $queryParams = array_merge(
                    $queryParams,
                    $params
                );
            }

            $sql = "
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,
                    i.subtotal,
                    i.discount_amount,
                    i.taxable_amount,
                    i.cgst_amount,
                    i.sgst_amount,
                    i.igst_amount,
                    i.total_amount,
                    i.amount_paid,
                    i.status,

                    c.customer_name,

                    COALESCE(
                        p.payment_total,
                        0
                    ) AS payments_received,

                    COALESCE(
                        r.return_total,
                        0
                    ) AS returns_amount

                FROM invoices i

                LEFT JOIN customers c
                    ON c.business_id = i.business_id
                    AND c.id = i.customer_id

                LEFT JOIN (
                    SELECT
                        business_id,
                        invoice_id,
                        SUM(amount) AS payment_total
                    FROM invoice_payments
                    GROUP BY business_id, invoice_id
                ) p
                    ON p.business_id = i.business_id
                    AND p.invoice_id = i.id

                LEFT JOIN (
                    SELECT
                        business_id,
                        invoice_id,
                        SUM(refund_amount) AS return_total
                    FROM sales_returns
                    GROUP BY business_id, invoice_id
                ) r
                    ON r.business_id = i.business_id
                    AND r.invoice_id = i.id

                WHERE $where

                ORDER BY i.invoice_date DESC
            ";

            $stmt = $this->conn->prepare($sql);

            $stmt->execute($queryParams);

            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,

                "count" => count($invoices),

                "filters" => [
                    "start_date" => $startDate,
                    "end_date" => $endDate
                ],

                "sales" => $invoices
            ]);

        } catch (InvalidArgumentException $e) {

            $this->respond(400, [
                "success" => false,
                "message" => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log($e->getMessage());

            $this->respond(500, [
                "success" => false,
                "message" => "Unable to generate sales report"
            ]);
        }
    }

    /**
     * Financial summary report.
     */
    public function financialSummary(int $businessId): void
    {
        try {
            [$startDate, $endDate] = $this->getDateFilters();

            /*
             * 1. Sales totals.
             */

            $invoiceConditions = [
                'business_id = ?',
                "status != 'VOID'"
            ];

            $invoiceParams = [
                $businessId
            ];

            if ($startDate !== null) {
                $invoiceConditions[] = 'invoice_date >= ?';

                $invoiceParams[] = $startDate . ' 00:00:00';
            }

            if ($endDate !== null) {
                $invoiceConditions[] = 'invoice_date <= ?';

                $invoiceParams[] = $endDate . ' 23:59:59';
            }

            $invoiceWhere = implode(
                ' AND ',
                $invoiceConditions
            );

            $stmt = $this->conn->prepare("
                SELECT
                    COALESCE(SUM(total_amount), 0) AS gross_sales,

                    COALESCE(SUM(discount_amount), 0) AS discounts,

                    COALESCE(SUM(amount_paid), 0) AS invoice_amount_paid,

                    COUNT(*) AS invoice_count

                FROM invoices

                WHERE $invoiceWhere
            ");

            $stmt->execute($invoiceParams);

            $sales = $stmt->fetch(PDO::FETCH_ASSOC);

            /*
             * 2. Sales returns.
             */

            $returnConditions = [
                'business_id = ?'
            ];

            $returnParams = [
                $businessId
            ];

            if ($startDate !== null) {
                $returnConditions[] = 'return_date >= ?';

                $returnParams[] = $startDate . ' 00:00:00';
            }

            if ($endDate !== null) {
                $returnConditions[] = 'return_date <= ?';

                $returnParams[] = $endDate . ' 23:59:59';
            }

            $stmt = $this->conn->prepare("
                SELECT
                    COALESCE(SUM(refund_amount), 0)

                FROM sales_returns

                WHERE " . implode(' AND ', $returnConditions)
            );

            $stmt->execute($returnParams);

            $returns = (float) $stmt->fetchColumn();

            /*
             * 3. Actual payment transactions.
             */

            $paymentConditions = [
                'business_id = ?'
            ];

            $paymentParams = [
                $businessId
            ];

            if ($startDate !== null) {
                $paymentConditions[] = 'payment_date >= ?';

                $paymentParams[] = $startDate . ' 00:00:00';
            }

            if ($endDate !== null) {
                $paymentConditions[] = 'payment_date <= ?';

                $paymentParams[] = $endDate . ' 23:59:59';
            }

            $stmt = $this->conn->prepare("
                SELECT
                    COALESCE(SUM(amount), 0)

                FROM invoice_payments

                WHERE " . implode(' AND ', $paymentConditions)
            );

            $stmt->execute($paymentParams);

            $paymentsReceived = (float) $stmt->fetchColumn();

            /*
             * 4. Expense totals.
             */

            $expenseConditions = [
                'business_id = ?'
            ];

            $expenseParams = [
                $businessId
            ];

            if ($startDate !== null) {
                $expenseConditions[] = 'expense_date >= ?';

                $expenseParams[] = $startDate;
            }

            if ($endDate !== null) {
                $expenseConditions[] = 'expense_date <= ?';

                $expenseParams[] = $endDate;
            }

            $expenseWhere = implode(
                ' AND ',
                $expenseConditions
            );

            $stmt = $this->conn->prepare("
                SELECT
                    COALESCE(SUM(amount), 0) AS total_expenses,

                    COUNT(*) AS expense_count

                FROM expenses

                WHERE $expenseWhere
            ");

            $stmt->execute($expenseParams);

            $expenseSummary = $stmt->fetch(PDO::FETCH_ASSOC);

            /*
             * 5. Expense category breakdown.
             */

            $stmt = $this->conn->prepare("
                SELECT
                    category,

                    SUM(amount) AS total_amount

                FROM expenses

                WHERE $expenseWhere

                GROUP BY category

                ORDER BY total_amount DESC
            ");

            $stmt->execute($expenseParams);

            $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

            /*
             * 6. Cost of goods sold.
             * Returned and restocked items reduce COGS.
             */

            $cogsConditions = [
                'inv.business_id = ?',
                "inv.status != 'VOID'"
            ];

            $cogsParams = [
                $businessId
            ];

            if ($startDate !== null) {
                $cogsConditions[] = 'inv.invoice_date >= ?';

                $cogsParams[] = $startDate . ' 00:00:00';
            }

            if ($endDate !== null) {
                $cogsConditions[] = 'inv.invoice_date <= ?';

                $cogsParams[] = $endDate . ' 23:59:59';
            }

            $cogsWhere = implode(
                ' AND ',
                $cogsConditions
            );

            $stmt = $this->conn->prepare("
                SELECT
                    COALESCE(
                        SUM(
                            ii.unit_cost * GREATEST(
                                ii.quantity - COALESCE(
                                    ri.returned_quantity,
                                    0
                                ),
                                0
                            )
                        ),
                        0
                    )

                FROM invoice_items ii

                INNER JOIN invoices inv
                    ON inv.business_id = ii.business_id
                    AND inv.id = ii.invoice_id

                LEFT JOIN (
                    SELECT
                        business_id,
                        invoice_item_id,
                        SUM(quantity) AS returned_quantity

                    FROM sales_return_items

                    WHERE restock = TRUE

                    GROUP BY
                        business_id,
                        invoice_item_id

                ) ri
                    ON ri.business_id = ii.business_id
                    AND ri.invoice_item_id = ii.id

                WHERE $cogsWhere
            ");

            $stmt->execute($cogsParams);

            $cogs = (float) $stmt->fetchColumn();

            /*
             * 7. Financial calculations.
             */

            $grossSales = (float) $sales['gross_sales'];

            $discounts = (float) $sales['discounts'];

            $totalExpenses = (float) $expenseSummary['total_expenses'];

            $netSales = $grossSales - $returns;

            $estimatedProfit = (
                $netSales - $cogs - $totalExpenses
            );

            /*
             * 8. Final JSON response.
             */

            $this->respond(200, [

                "success" => true,

                "period" => [
                    "start_date" => $startDate,
                    "end_date" => $endDate
                ],

                "sales" => [

                    "invoice_count" => (int) $sales['invoice_count'],

                    "gross_sales" => number_format(
                        $grossSales,
                        2,
                        '.',
                        ''
                    ),

                    "discounts" => number_format(
                        $discounts,
                        2,
                        '.',
                        ''
                    ),

                    "returns" => number_format(
                        $returns,
                        2,
                        '.',
                        ''
                    ),

                    "net_sales" => number_format(
                        $netSales,
                        2,
                        '.',
                        ''
                    )
                ],

                "payments" => [

                    "received" => number_format(
                        $paymentsReceived,
                        2,
                        '.',
                        ''
                    ),

                    "invoice_amount_paid" => number_format(
                        (float) $sales['invoice_amount_paid'],
                        2,
                        '.',
                        ''
                    )
                ],

                "expenses" => [

                    "count" => (int) $expenseSummary['expense_count'],

                    "total" => number_format(
                        $totalExpenses,
                        2,
                        '.',
                        ''
                    ),

                    "by_category" => $categories
                ],

                "cost_of_goods_sold" => number_format(
                    $cogs,
                    2,
                    '.',
                    ''
                ),

                "estimated_profit" => number_format(
                    $estimatedProfit,
                    2,
                    '.',
                    ''
                ),

                "profit_note" =>
                    "Estimated profit = net sales - COGS - expenses. " .
                    "Returned items reduce COGS only when restocked. " .
                    "Actual cash refunds are not recorded by the current returns API."
            ]);

        } catch (InvalidArgumentException $e) {

            $this->respond(400, [
                "success" => false,
                "message" => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log($e->getMessage());

            $this->respond(500, [
                "success" => false,
                "message" => "Unable to generate financial summary"
            ]);
        }
    }

    /**
     * Export sales report as a downloadable CSV file.
     */
    public function exportSalesCsv(int $businessId): void
    {
        try {
            [$startDate, $endDate] = $this->getDateFilters();

            [$conditions, $params] = $this->getDateConditions(
                'i.invoice_date',
                $startDate,
                $endDate
            );

            $where = 'i.business_id = ? AND i.status != ?';
            $queryParams = [$businessId, 'VOID'];

            if (!empty($conditions)) {
                $where .= ' AND ' . implode(' AND ', $conditions);
                $queryParams = array_merge($queryParams, $params);
            }

            $sql = "
                SELECT
                    i.invoice_number,
                    i.invoice_date,
                    c.customer_name,
                    i.subtotal,
                    i.total_amount,
                    i.amount_paid,
                    i.status,
                    COALESCE(p.payment_total, 0) AS payments_received,
                    COALESCE(r.return_total, 0) AS returns_amount
                FROM invoices i
                LEFT JOIN customers c
                    ON c.business_id = i.business_id
                    AND c.id = i.customer_id
                LEFT JOIN (
                    SELECT business_id, invoice_id, SUM(amount) AS payment_total
                    FROM invoice_payments
                    GROUP BY business_id, invoice_id
                ) p
                    ON p.business_id = i.business_id
                    AND p.invoice_id = i.id
                LEFT JOIN (
                    SELECT business_id, invoice_id, SUM(refund_amount) AS return_total
                    FROM sales_returns
                    GROUP BY business_id, invoice_id
                ) r
                    ON r.business_id = i.business_id
                    AND r.invoice_id = i.id
                WHERE $where
                ORDER BY i.invoice_date DESC
            ";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute($queryParams);

            header('Content-Type: text/csv; charset=UTF-8');
            header('Content-Disposition: attachment; filename="sales-report.csv"');
            header('Cache-Control: no-store');

            $output = fopen('php://output', 'w');
            fwrite($output, "\xEF\xBB\xBF");

            fputcsv($output, [
                'Invoice Number',
                'Invoice Date',
                'Customer',
                'Subtotal',
                'Total Amount',
                'Amount Paid',
                'Status',
                'Payments Received',
                'Returns Amount'
            ]);

            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                foreach (['invoice_number', 'customer_name', 'status'] as $field) {
                    $value = (string) ($row[$field] ?? '');
                    if (preg_match('/^[=+\-@\t\r]/', $value)) {
                        $row[$field] = "'" . $value;
                    }
                }

                fputcsv($output, array_values($row));
            }

            fclose($output);
        } catch (InvalidArgumentException $e) {
            http_response_code(400);
            header('Content-Type: application/json');
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode([
                'success' => false,
                'message' => 'Unable to export sales report'
            ]);
        }
    }
}
