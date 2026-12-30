<?php

require_once __DIR__ . '/../Controllers/CustomerController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$customerController = new CustomerController();

// Customer collection routes
if (preg_match('#^/api/businesses/([0-9]+)/customers$#', $uri, $matches)) {

    $businessId = (int) $matches[1];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $customerController->index($businessId);

    } elseif ($method === 'POST') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $customerController->store($businessId);

    } else {

        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Individual customer routes
} elseif (preg_match('#^/api/businesses/([0-9]+)/customers/([0-9]+)$#', $uri, $matches)) {

    $businessId = (int) $matches[1];
    $customerId = (int) $matches[2];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $customerController->show($businessId, $customerId);

    } elseif ($method === 'PUT') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $customerController->update($businessId, $customerId);

    } elseif ($method === 'DELETE') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $customerController->destroy($businessId, $customerId);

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
        "message" => "Customer route not found"
    ]);
}
