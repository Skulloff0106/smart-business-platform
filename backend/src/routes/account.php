<?php
require_once __DIR__ . '/../Controllers/AccountController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' ||
    parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) !== '/api/account/password') {
    http_response_code(405);
    echo json_encode(['success'=>false,'message'=>'Method not allowed']);
    exit;
}

$userId = (int) AuthMiddleware::authenticate();
$controller = new AccountController();
$controller->changePassword($userId);