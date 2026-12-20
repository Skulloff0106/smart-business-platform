<?php

require_once __DIR__ . '/../controllers/DashboardController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed"
    ]);
    exit;
}

if (preg_match('#^/api/businesses/([0-9]+)/dashboard$#', $uri, $matches)) {
    $businessId = (int) $matches[1];

    AuthMiddleware::requireBusinessRole(
        $businessId,
        $userId,
        ['Owner', 'Manager', 'Employee']
    );

    $dashboardController = new DashboardController();
    $dashboardController->index($businessId);
} else {
    http_response_code(404);
    echo json_encode([
        "success" => false,
        "message" => "Dashboard route not found"
    ]);
}
