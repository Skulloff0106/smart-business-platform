<?php

require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$authController = new AuthController();

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method === 'POST' && $uri === '/api/register') {

    $authController->register();

} elseif ($method === 'POST' && $uri === '/api/login') {

    $authController->login();

} elseif ($method === 'POST' && $uri === '/api/logout') {

    $userId = AuthMiddleware::authenticate();

    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';

    preg_match('/^Bearer\s+(\S+)$/i', $authHeader, $matches);

    $authController->logout($matches[1]);

} else {

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Authentication route not found"
    ]);
}
