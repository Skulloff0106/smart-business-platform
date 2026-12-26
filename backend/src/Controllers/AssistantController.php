
<?php

require_once __DIR__ . '/../../config/database.php';

class AssistantController
{
    private PDO $conn;

    public function __construct()
    {
        $database = new Database();
        $this->conn = $database->connect();
    }

    private function respond(int $status, array $data): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');

        echo json_encode(
            $data,
            JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
        );
    }

    private function fetchOne(string $sql, int $businessId): array
    {
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':business_id' => $businessId]);

        return $stmt->fetch(PDO::FETCH_ASSOC) ?: [];
    }

    private function fetchAll(string $sql, int $businessId): array
    {
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':business_id' => $businessId]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    private function buildBusinessContext(int $businessId): array
    {
        $business = $this->fetchOne(
            "SELECT business_name, business_type
             FROM businesses
             WHERE id = :business_id
             LIMIT 1",
            $businessId
        );

        if (!$business) {
            throw new RuntimeException('Business not found');
        }

        $sales = $this->fetchOne(
            "SELECT
                COUNT(*) AS invoice_count,
                COALESCE(SUM(total_amount), 0) AS gross_sales,
                COALESCE(SUM(amount_paid), 0) AS amount_collected,
                COALESCE(SUM(total_amount - amount_paid), 0) AS outstanding_amount
             FROM invoices
             WHERE business_id = :business_id
               AND status != 'VOID'",
            $businessId
        );

        $monthlySales = $this->fetchOne(
            "SELECT
                COUNT(*) AS invoice_count,
                COALESCE(SUM(total_amount), 0) AS gross_sales,
                COALESCE(SUM(amount_paid), 0) AS amount_collected
             FROM invoices
             WHERE business_id = :business_id
               AND status != 'VOID'
               AND invoice_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
               AND invoice_date < DATE_ADD(
                   LAST_DAY(CURDATE()),
                   INTERVAL 1 DAY
               )",
            $businessId
        );

        $returns = $this->fetchOne(
            "SELECT COALESCE(SUM(refund_amount), 0) AS returned_amount
             FROM sales_returns
             WHERE business_id = :business_id",
            $businessId
        );

        $expenses = $this->fetchOne(
            "SELECT
                COUNT(*) AS expense_count,
                COALESCE(SUM(amount), 0) AS total_expenses
             FROM expenses
             WHERE business_id = :business_id",
            $businessId
        );

        $monthlyExpenses = $this->fetchOne(
            "SELECT
                COUNT(*) AS expense_count,
                COALESCE(SUM(amount), 0) AS total_expenses
             FROM expenses
             WHERE business_id = :business_id
               AND expense_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
               AND expense_date < DATE_ADD(
                   LAST_DAY(CURDATE()),
                   INTERVAL 1 DAY
               )",
            $businessId
        );

        $inventory = $this->fetchOne(
            "SELECT
                COUNT(p.id) AS total_products,
                COALESCE(SUM(s.quantity), 0) AS total_units,
                COALESCE(SUM(
                    CASE
                        WHEN s.id IS NULL OR s.quantity <= s.reorder_level
                        THEN 1
                        ELSE 0
                    END
                ), 0) AS low_stock_products,
                COALESCE(SUM(
                    CASE
                        WHEN s.id IS NOT NULL AND s.quantity = 0
                        THEN 1
                        ELSE 0
                    END
                ), 0) AS out_of_stock_products
             FROM products p
             LEFT JOIN stock s
                ON s.business_id = p.business_id
                AND s.product_id = p.id
             WHERE p.business_id = :business_id",
            $businessId
        );

        $lowStockProducts = $this->fetchAll(
            "SELECT
                p.product_name,
                p.sku,
                COALESCE(s.quantity, 0) AS current_stock,
                COALESCE(s.reorder_level, 0) AS reorder_level
             FROM products p
             LEFT JOIN stock s
                ON s.business_id = p.business_id
                AND s.product_id = p.id
             WHERE p.business_id = :business_id
               AND (
                    s.id IS NULL
                    OR s.quantity <= s.reorder_level
               )
             ORDER BY
                COALESCE(s.quantity, 0) ASC,
                p.product_name ASC
             LIMIT 10",
            $businessId
        );

        $topProducts = $this->fetchAll(
            "SELECT
                p.product_name,
                p.sku,
                COALESCE(SUM(ii.quantity), 0) AS units_sold,
                COALESCE(SUM(ii.line_total), 0) AS revenue
             FROM invoice_items ii
             INNER JOIN invoices i
                ON i.business_id = ii.business_id
                AND i.id = ii.invoice_id
             INNER JOIN products p
                ON p.business_id = ii.business_id
                AND p.id = ii.product_id
             WHERE ii.business_id = :business_id
               AND i.status != 'VOID'
             GROUP BY p.id, p.product_name, p.sku
             ORDER BY units_sold DESC
             LIMIT 5",
            $businessId
        );

        $expenseCategories = $this->fetchAll(
            "SELECT
                category,
                COALESCE(SUM(amount), 0) AS total_amount
             FROM expenses
             WHERE business_id = :business_id
             GROUP BY category
             ORDER BY total_amount DESC
             LIMIT 5",
            $businessId
        );

        return [
            'business' => [
                'name' => $business['business_name'],
                'type' => $business['business_type']
            ],
            'sales' => [
                'all_time' => $sales,
                'current_month' => $monthlySales,
                'recorded_returns' => $returns['returned_amount'] ?? 0
            ],
            'expenses' => [
                'all_time' => $expenses,
                'current_month' => $monthlyExpenses,
                'top_categories' => $expenseCategories
            ],
            'inventory' => [
                'summary' => $inventory,
                'low_stock_products' => $lowStockProducts
            ],
            'top_products' => $topProducts,
            'data_notes' => [
                'Sales exclude VOID invoices.',
                'Recorded returns are return records, not confirmation of cash refunds.',
                'Profit is not supplied as a verified figure by this endpoint.',
                'Inventory valuation is not included in this context.'
            ]
        ];
    }

    public function ask(int $businessId): void
    {
        try {
            if ($businessId <= 0) {
                $this->respond(400, [
                    'success' => false,
                    'message' => 'Invalid business identifier.'
                ]);
                return;
            }

            $rawBody = file_get_contents('php://input');
            $input = json_decode($rawBody ?: '', true);

            if (!is_array($input)) {
                $this->respond(400, [
                    'success' => false,
                    'message' => 'Invalid JSON request body.'
                ]);
                return;
            }

            $question = trim((string) ($input['question'] ?? ''));

            if (mb_strlen($question) < 3 || mb_strlen($question) > 1000) {
                $this->respond(422, [
                    'success' => false,
                    'message' => 'Question must contain between 3 and 1000 characters.'
                ]);
                return;
            }

            // Build context only from the authenticated business.
            $businessContext = $this->buildBusinessContext($businessId);

            $payload = json_encode([
                'question' => $question,
                'business_context' => $businessContext
            ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);

            $aiBaseUrl = rtrim(
                getenv('AI_SERVICE_URL') ?: 'http://ai-service:8001',
                '/'
            );

            $aiUrl = $aiBaseUrl . '/assistant/query';

            $httpContext = stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => implode("\r\n", [
                        'Content-Type: application/json',
                        'Accept: application/json',
                        'Connection: close'
                    ]),
                    'content' => $payload,
                    'timeout' => 45,
                    'ignore_errors' => true
                ]
            ]);

            $response = @file_get_contents(
                $aiUrl,
                false,
                $httpContext
            );

            $httpStatus = 0;

            if (
                isset($http_response_header[0]) &&
                preg_match(
                    '/HTTP\/\S+\s+(\d+)/',
                    $http_response_header[0],
                    $matches
                )
            ) {
                $httpStatus = (int) $matches[1];
            }

            if ($response === false || $httpStatus < 200 || $httpStatus >= 300) {
                error_log(
                    'NEXORA AI request failed. URL: '
                    . $aiUrl
                    . ' HTTP status: '
                    . $httpStatus
                );

                $this->respond(502, [
                    'success' => false,
                    'message' => 'The AI assistant is temporarily unavailable. Please try again.'
                ]);
                return;
            }

            $aiResult = json_decode($response, true);

            if (!is_array($aiResult) || empty($aiResult['success'])) {
                error_log('NEXORA AI returned an invalid response.');

                $this->respond(502, [
                    'success' => false,
                    'message' => 'The AI assistant returned an invalid response.'
                ]);
                return;
            }

            $answer = $aiResult['answer']
                ?? $aiResult['result']['answer']
                ?? null;

            if (!is_string($answer) || trim($answer) === '') {
                $this->respond(502, [
                    'success' => false,
                    'message' => 'The AI assistant did not return a valid answer.'
                ]);
                return;
            }

            $this->respond(200, [
                'success' => true,
                'answer' => trim($answer),
                'business_id' => $businessId
            ]);

        } catch (Throwable $e) {
            error_log(
                'NEXORA assistant error: ' . $e->getMessage()
            );

            $this->respond(500, [
                'success' => false,
                'message' => 'Unable to process your business question.'
            ]);
        }
    }
}
