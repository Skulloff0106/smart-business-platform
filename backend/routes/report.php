<?php

require_once __DIR__ . '/../controllers/ReportController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed"
    ]);
    exit;
}

if (
    preg_match(
        '#^/api/businesses/([0-9]+)/reports/(sales|financial-summary|expenses|inventory-valuation|product-performance|sales/export|expenses/export|inventory-valuation/export|product-performance/export)$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];
    $reportType = $matches[2];

    AuthMiddleware::requireBusinessRole(
        $businessId,
        $userId,
        ['Owner', 'Manager', 'Employee']
    );

    $reportController = new ReportController();

    switch ($reportType) {
        case 'sales':
            $reportController->sales($businessId);
            break;

        case 'financial-summary':
            $reportController->financialSummary($businessId);
            break;

        case 'expenses':
            $reportController->expenseReport($businessId);
            break;

        case 'inventory-valuation':
            $reportController->inventoryValuation($businessId);
            break;

        case 'product-performance':
            $reportController->productPerformance($businessId);
            break;

        case 'sales/export':
            $reportController->exportSalesCsv($businessId);
            break;

        case 'expenses/export':
            $reportController->exportExpensesCsv($businessId);
            break;

        case 'inventory-valuation/export':
            $reportController->exportInventoryValuationCsv($businessId);
            break;

        case 'product-performance/export':
            $reportController->exportProductPerformanceCsv($businessId);
            break;
    }

    exit;
}

http_response_code(404);
echo json_encode([
    "success" => false,
    "message" => "Report route not found"
]);
