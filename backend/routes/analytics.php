<?php

require_once __DIR__ . '/../Controllers/AnalyticsController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed"
    ]);
    exit;
}

$userId = AuthMiddleware::authenticate();

if (
    preg_match(
        '#^/api/businesses/([0-9]+)/analytics/(products|inventory|forecast|anomalies)$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    AuthMiddleware::requireBusinessRole(
        $businessId,
        $userId,
        ['Owner', 'Manager', 'Employee']
    );

    $analyticsController = new AnalyticsController();

    if ($matches[2] === 'products') {
        $analyticsController->productPerformance($businessId);
    } elseif ($matches[2] === 'inventory') {
        $analyticsController->inventoryAnalytics($businessId);
    } elseif ($matches[2] === 'forecast') {
        $analyticsController->salesForecast($businessId);
    } else {
        $analyticsController->salesAnomalies($businessId);
    }

} else {
    http_response_code(404);
    echo json_encode([
        "success" => false,
        "message" => "Analytics route not found"
    ]);
}
