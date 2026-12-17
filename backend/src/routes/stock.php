<?php

require_once __DIR__ . '/../controllers/StockController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$stockController = new StockController();

if (
    preg_match(
        '#^/api/businesses/([0-9]+)/stock$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $stockController->index($businessId);
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/stock/in$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    if ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $stockController->stockIn($businessId, $userId);
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/stock/out$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    if ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $stockController->stockOut($businessId, $userId);
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/stock/movements$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $stockController->movements($businessId);
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

} else {
    http_response_code(404);
    echo json_encode([
        "success" => false,
        "message" => "Stock route not found"
    ]);
}
