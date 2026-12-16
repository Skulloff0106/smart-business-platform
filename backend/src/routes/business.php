<?php

require_once __DIR__ . '/../controllers/BusinessController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method === 'POST' && $uri === '/api/businesses') {

    $userId = AuthMiddleware::authenticate();

    $businessController = new BusinessController();
    $businessController->register($userId);

} else {

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Business route not found"
    ]);
}
