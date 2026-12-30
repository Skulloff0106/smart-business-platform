<?php

require_once __DIR__ . '/../controllers/ExpenseController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$expenseController = new ExpenseController();

// Expense collection
if (preg_match('#^/api/businesses/([0-9]+)/expenses$#', $uri, $matches)) {

    $businessId = (int) $matches[1];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $expenseController->index($businessId);

    } elseif ($method === 'POST') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $expenseController->store($businessId, $userId);

    } else {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Individual expense
} elseif (
    preg_match(
        '#^/api/businesses/([0-9]+)/expenses/([0-9]+)$#',
        $uri,
        $matches
    )
) {

    $businessId = (int) $matches[1];
    $expenseId = (int) $matches[2];

    if ($method === 'GET') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $expenseController->show($businessId, $expenseId);

    } elseif ($method === 'PUT') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $expenseController->update($businessId, $expenseId);

    } elseif ($method === 'DELETE') {
        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $expenseController->destroy($businessId, $expenseId);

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
        "message" => "Expense route not found"
    ]);
}
