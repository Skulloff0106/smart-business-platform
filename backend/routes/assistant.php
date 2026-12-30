<?php

require_once __DIR__ . '/../Controllers/AssistantController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Method not allowed'
    ]);
    exit;
}

$userId = AuthMiddleware::authenticate();

if (
    preg_match(
        '#^/api/businesses/([0-9]+)/assistant/query$#',
        $uri,
        $matches
    )
) {
    $businessId = (int) $matches[1];

    AuthMiddleware::requireBusinessRole(
        $businessId,
        $userId,
        ['Owner', 'Manager', 'Employee']
    );

    $controller = new AssistantController();
    $controller->ask($businessId);

} else {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'message' => 'Assistant route not found'
    ]);
}
