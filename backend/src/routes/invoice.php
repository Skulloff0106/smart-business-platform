<?php

require_once __DIR__ . '/../Controllers/InvoiceController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$invoiceController = new InvoiceController();

// Invoice payments
if (
    preg_match(
        '#^/api/businesses/([0-9]+)/invoices/([0-9]+)/payments$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];
    $invoiceId = (int) $matches[2];

    if ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $invoiceController->recordPayment(
            $businessId,
            $invoiceId,
            $userId
        );
    } elseif ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );
        $invoiceController->payments($businessId, $invoiceId);
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Sales returns
} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/invoices/([0-9]+)/returns$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];
    $invoiceId = (int) $matches[2];

    if ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $invoiceController->recordReturn(
            $businessId,
            $invoiceId,
            $userId
        );
    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Invoice collection
} elseif (preg_match('#^/api/businesses/([0-9]+)/invoices$#', $uri, $matches)) {

    $businessId = (int) $matches[1];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $invoiceController->index($businessId);

    } elseif ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $invoiceController->store($businessId, $userId);

    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Individual invoice
} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/invoices/([0-9]+)$#',
        $uri,
        $matches
    )
) {

    $businessId = (int) $matches[1];
    $invoiceId = (int) $matches[2];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $invoiceController->show($businessId, $invoiceId);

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
        "message" => "Invoice route not found"
    ]);
}
