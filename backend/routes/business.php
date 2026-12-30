<?php

require_once __DIR__ . '/../controllers/BusinessController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();

$businessController = new BusinessController();

if ($method === 'POST' && $uri === '/api/businesses') {

    $businessController->register($userId);

} elseif ($method === 'GET' && $uri === '/api/businesses') {

    $businessController->index($userId);

} elseif (
    $method === 'PUT' &&
    preg_match('#^/api/businesses/([0-9]+)$#', $uri, $matches)
) {

    $businessId = (int) $matches[1];

    AuthMiddleware::requireBusinessRole(
        $businessId,
        $userId,
        ['Owner']
    );

    $businessController->update($businessId);

} elseif (
    $method === 'GET' &&
    preg_match('#^/api/businesses/([0-9]+)$#', $uri, $matches)
) {

    $businessId = (int) $matches[1];

    $businessController->show($businessId, $userId);

} else {

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Business route not found"
    ]);
}
