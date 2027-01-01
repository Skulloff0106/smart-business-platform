<?php

require_once __DIR__ . '/../../config/database.php';

class AnalyticsController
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
        header('Content-Type: application/json');
        echo json_encode($data);
    }

    /**
     * Product performance analytics.
     */
    public function productPerformance(int $businessId): void
    {
        try {
            $sql = "
                SELECT
                    p.id AS product_id,
                    p.product_name,
                    p.sku,
                    p.category,

                    COALESCE(SUM(ii.quantity), 0) AS units_sold,
                    COALESCE(SUM(ii.line_total), 0) AS revenue,

                    COALESCE(
                        SUM(ii.quantity * ii.unit_cost),
                        0
                    ) AS total_cost,

                    COALESCE(
                        SUM(ii.line_total - (ii.quantity * ii.unit_cost)),
                        0
                    ) AS estimated_margin

                FROM products p

                LEFT JOIN invoices i
                    ON i.business_id = p.business_id
                    AND i.status != 'VOID'

                LEFT JOIN invoice_items ii
                    ON ii.business_id = p.business_id
                    AND ii.invoice_id = i.id
                    AND ii.product_id = p.id

                WHERE p.business_id = ?

                GROUP BY
                    p.id,
                    p.product_name,
                    p.sku,
                    p.category

                ORDER BY revenue DESC
            ";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$businessId]);

            $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $this->respond(200, [
                "success" => true,
                "count" => count($products),
                "products" => $products
            ]);

        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->respond(500, [
                "success" => false,
                "message" => "Unable to generate product analytics"
            ]);
        }
    }

    /**
     * Inventory analytics and low-stock alerts.
     */
    public function inventoryAnalytics(int $businessId): void
    {
        try {
            $sql = "
                SELECT
                    p.id AS product_id,
                    p.product_name,
                    p.sku,
                    p.category,

                    COALESCE(s.quantity, 0) AS current_stock,
                    COALESCE(s.reorder_level, 0) AS reorder_level,

                    CASE
                        WHEN s.id IS NULL THEN 'NO STOCK RECORD'
                        WHEN s.quantity = 0 THEN 'OUT OF STOCK'
                        WHEN s.quantity <= s.reorder_level THEN 'LOW STOCK'
                        ELSE 'IN STOCK'
                    END AS stock_status

                FROM products p

                LEFT JOIN stock s
                    ON s.business_id = p.business_id
                    AND s.product_id = p.id

                WHERE p.business_id = ?

                ORDER BY
                    CASE
                        WHEN s.id IS NULL THEN 1
                        WHEN s.quantity = 0 THEN 2
                        WHEN s.quantity <= s.reorder_level THEN 3
                        ELSE 4
                    END,
                    p.product_name ASC
            ";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$businessId]);

            $inventory = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $lowStock = array_values(array_filter(
                $inventory,
                function ($item) {
                    return in_array(
                        $item['stock_status'],
                        ['LOW STOCK', 'OUT OF STOCK', 'NO STOCK RECORD'],
                        true
                    );
                }
            ));

            $this->respond(200, [
                "success" => true,
                "summary" => [
                    "total_products" => count($inventory),
                    "low_stock_products" => count($lowStock)
                ],
                "low_stock_alerts" => $lowStock,
                "inventory" => $inventory
            ]);

        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->respond(500, [
                "success" => false,
                "message" => "Unable to generate inventory analytics"
            ]);
        }
    }

    /**
     * Generate a seven-day sales forecast using the Python AI service.
     */
    public function salesForecast(int $businessId): void
    {
        try {
            // Get daily sales for the last 30 calendar days.
            $sql = "
                SELECT
                    DATE(invoice_date) AS sales_date,
                    COALESCE(SUM(total_amount), 0) AS revenue
                FROM invoices
                WHERE business_id = ?
                  AND status != 'VOID'
                  AND invoice_date >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
                  AND invoice_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                GROUP BY DATE(invoice_date)
                ORDER BY sales_date ASC
            ";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$businessId]);

            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            if (empty($rows)) {
                $this->respond(422, [
                    "success" => false,
                    "message" => "No sales history available for forecasting"
                ]);
                return;
            }

            // Convert database results into a date => revenue lookup.
            $salesByDate = [];

            foreach ($rows as $row) {
                $salesByDate[$row['sales_date']] = (float) $row['revenue'];
            }

            // Include days with no sales as zero-revenue days.
            $today = new DateTimeImmutable(
                (string) $this->conn->query("SELECT CURDATE()")->fetchColumn()
            );

            $history = [];

            for ($offset = 29; $offset >= 0; $offset--) {
                $day = $today->modify("-{$offset} days");
                $date = $day->format('Y-m-d');

                $history[] = [
                    "date" => $date,
                    "revenue" => $salesByDate[$date] ?? 0.0
                ];
            }

            // Send the history to the Python AI service.
            $payload = json_encode([
                "history" => $history,
                "periods" => 7
            ]);

            if ($payload === false) {
                throw new RuntimeException("Unable to encode sales history");
            }

            $context = stream_context_create([
                "http" => [
                    "method" => "POST",
                    "header" => "Content-Type: application/json\r\n",
                    "content" => $payload,
                    "timeout" => 5,
                    "ignore_errors" => true
                ]
            ]);

            $response = @file_get_contents(
                rtrim(getenv('AI_SERVICE_URL') ?: 'http://ai-service:8001', '/') . '/forecast',
                false,
                $context
            );

            $httpStatus = 0;

            if (isset($http_response_header[0])) {
                if (preg_match(
                    '/HTTP\/\S+\s+(\d+)/',
                    $http_response_header[0],
                    $matches
                )) {
                    $httpStatus = (int) $matches[1];
                }
            }

            if ($response === false || $httpStatus !== 200) {
                $debugInfo = [
                    "response_failed" => ($response === false),
                    "http_status" => $httpStatus,
                    "last_error" => error_get_last()
                ];

                file_put_contents(
                    "/tmp/nexora-forecast-debug.log",
                    json_encode($debugInfo) . PHP_EOL,
                    FILE_APPEND
                );

                error_log("AI forecast service unavailable. HTTP status: " . $httpStatus);

                $this->respond(502, [
                    "success" => false,
                    "message" => "Unable to retrieve forecast from AI service"
                ]);
                return;
            }

            $forecastData = json_decode($response, true);

            if (
                !is_array($forecastData) ||
                empty($forecastData['success']) ||
                !isset($forecastData['result'])
            ) {
                $this->respond(502, [
                    "success" => false,
                    "message" => "Invalid response from AI service"
                ]);
                return;
            }

            $this->respond(200, [
                "success" => true,
                "business_id" => $businessId,
                "historical_days" => count($history),
                "forecast" => $forecastData['result'],
                "note" => "Forecast is a statistical linear-trend baseline, not a trained machine-learning model."
            ]);

        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->respond(500, [
                "success" => false,
                "message" => "Unable to generate sales forecast"
            ]);
        }
    }

    /**
     * Detect unusual daily revenue for the authenticated business.
     */
    public function salesAnomalies(int $businessId): void
    {
        try {
            $sql = "
                SELECT
                    DATE(invoice_date) AS sales_date,
                    COALESCE(SUM(total_amount), 0) AS revenue
                FROM invoices
                WHERE business_id = ?
                  AND status != 'VOID'
                  AND invoice_date >= DATE_SUB(CURDATE(), INTERVAL 89 DAY)
                  AND invoice_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                GROUP BY DATE(invoice_date)
                ORDER BY sales_date ASC
            ";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$businessId]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Use dates with recorded sales only. Closed days and weekends
            // are not treated as zero-revenue anomalies.
            $history = [];
            foreach ($rows as $row) {
                $history[] = [
                    'date' => (string) $row['sales_date'],
                    'revenue' => (float) $row['revenue']
                ];
            }

            if (count($history) < 5) {
                $this->respond(422, [
                    'success' => false,
                    'message' => 'At least five distinct days of recorded sales are required for anomaly detection'
                ]);
                return;
            }

            $payload = json_encode(
                ['history' => $history],
                JSON_THROW_ON_ERROR
            );

            $context = stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => "Content-Type: application/json\r\nAccept: application/json\r\n",
                    'content' => $payload,
                    'timeout' => 10,
                    'ignore_errors' => true
                ]
            ]);

            $response = @file_get_contents(
                rtrim(getenv('AI_SERVICE_URL') ?: 'http://ai-service:8001', '/') . '/anomalies',
                false,
                $context
            );

            $httpStatus = 0;
            if (isset($http_response_header[0]) &&
                preg_match('/HTTP\/\S+\s+(\d+)/', $http_response_header[0], $matches)
            ) {
                $httpStatus = (int) $matches[1];
            }

            if ($response === false || $httpStatus !== 200) {
                error_log('AI anomaly service unavailable. HTTP status: ' . $httpStatus);
                $this->respond(502, [
                    'success' => false,
                    'message' => 'Unable to retrieve sales anomaly analysis'
                ]);
                return;
            }

            $result = json_decode($response, true);
            if (!is_array($result) || empty($result['success']) ||
                !isset($result['anomalies']) || !is_array($result['anomalies'])
            ) {
                $this->respond(502, [
                    'success' => false,
                    'message' => 'Invalid response from AI anomaly service'
                ]);
                return;
            }

            $this->respond(200, [
                'success' => true,
                'business_id' => $businessId,
                'history_days' => count($history),
                'total_anomalies' => count($result['anomalies']),
                'method' => $result['method'] ?? null,
                'baseline_revenue' => $result['baseline_revenue'] ?? null,
                'anomalies' => $result['anomalies'],
                'note' => $result['note'] ?? null
            ]);

        } catch (Throwable $e) {
            error_log('Sales anomaly analysis error: ' . $e->getMessage());
            $this->respond(500, [
                'success' => false,
                'message' => 'Unable to generate sales anomaly analysis'
            ]);
        }
    }

}
