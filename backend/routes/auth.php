<?php

// Start buffering before loading controllers or middleware.
ob_start();

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$authController = new AuthController();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

if ($method === 'POST' && $uri === '/api/register') {

    $authController->register();

} elseif ($method === 'POST' && $uri === '/api/login') {

    $authController->login();

} elseif ($method === 'POST' && $uri === '/api/logout') {

    $userId = AuthMiddleware::authenticate();

    $headers = function_exists('getallheaders')
        ? getallheaders()
        : [];

    $authHeader = $headers['Authorization']
        ?? $headers['authorization']
        ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? '');

    if (!preg_match('/^Bearer\s+(\S+)$/i', $authHeader, $matches)) {
        if (ob_get_level() > 0) {
            ob_clean();
        }

        http_response_code(401);

        echo json_encode([
            'success' => false,
            'message' => 'Access token required'
        ]);

        exit;
    }

    $authController->logout($matches[1]);

} else {

    if (ob_get_level() > 0) {
        ob_clean();
    }

    http_response_code(404);

    echo json_encode([
        'success' => false,
        'message' => 'Authentication route not found'
    ]);
}
