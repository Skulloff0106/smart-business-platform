<?php
require_once __DIR__ . '/../Controllers/EmployeeController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$userId = (int) AuthMiddleware::authenticate();

if (!preg_match('#^/api/businesses/([0-9]+)/employees(?:/([0-9]+(?:/reset-password)?|import|preview-xlsx))?$#', $uri, $matches)) {
    http_response_code(404);
    echo json_encode(['success'=>false,'message'=>'Employee route not found']);
    exit;
}

$businessId = (int)$matches[1];
$action = $matches[2] ?? '';

AuthMiddleware::requireBusinessRole($businessId, $userId, ['Owner']);
$controller = new EmployeeController();

if ($method === 'GET' && $action === '') {
    $controller->index($businessId);
} elseif ($method === 'POST' && $action === '') {
    $controller->create($businessId);
} elseif ($method === 'PUT' && ctype_digit($action)) {
    $controller->update($businessId, (int)$action);
} elseif ($method === 'POST' && $action === 'import') {
    $controller->import($businessId);
} elseif ($method === 'POST' && $action === 'preview-xlsx') {
    $controller->previewXlsx();
} elseif ($method === 'POST' && preg_match('#^([0-9]+)/reset-password$#', $action, $resetMatches)) {
    $controller->resetPassword($businessId, (int)$resetMatches[1]);
} else {
    http_response_code(405);
    echo json_encode(['success'=>false,'message'=>'Method not allowed']);
}