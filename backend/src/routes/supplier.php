<?php

require_once __DIR__ . '/../controllers/SupplierController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$supplierController = new SupplierController();

// Routes for the supplier collection
if (preg_match('#^/api/businesses/([0-9]+)/suppliers$#', $uri, $matches)) {

    $businessId = (int) $matches[1];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $supplierController->index($businessId);

    } elseif ($method === 'POST') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $supplierController->store($businessId);

    } else {

        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Routes for an individual supplier
} elseif (preg_match('#^/api/businesses/([0-9]+)/suppliers/([0-9]+)$#', $uri, $matches)) {

    $businessId = (int) $matches[1];
    $supplierId = (int) $matches[2];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $supplierController->show($businessId, $supplierId);

    } elseif ($method === 'PUT') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $supplierController->update($businessId, $supplierId);

    } elseif ($method === 'DELETE') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $supplierController->destroy($businessId, $supplierId);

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
        "message" => "Supplier route not found"
    ]);
}
