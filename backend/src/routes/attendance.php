<?php
require_once __DIR__ . '/../Controllers/AttendanceController.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$userId = (int) AuthMiddleware::authenticate();

if (!preg_match('#^/api/businesses/([0-9]+)/attendance(?:/(check-in|check-out|mark))?$#', $uri, $matches)) {
    http_response_code(404);
    echo json_encode(['success'=>false,'message'=>'Attendance route not found']);
    exit;
}

$businessId = (int)$matches[1];
$action = $matches[2] ?? '';
$role = AuthMiddleware::requireBusinessRole($businessId, $userId, ['Owner','Manager','Employee']);

$controller = new AttendanceController();

if ($method === 'GET' && $action === '') {
    $controller->index($businessId, $userId, $role);
} elseif ($method === 'POST' && in_array($action, ['check-in','check-out'], true)) {
    if ($role !== 'employee') {
        http_response_code(403);
        echo json_encode(['success'=>false,'message'=>'Only employees can check in or check out']);
        exit;
    }

    if ($action === 'check-in') {
        $controller->checkIn($businessId, $userId);
    } else {
        $controller->checkOut($businessId, $userId);
    }
} elseif ($method === 'POST' && $action === 'mark') {
    http_response_code(403);
    echo json_encode(['success'=>false,'message'=>'Manual attendance marking is disabled']);
} else {
    http_response_code(405);
    echo json_encode(['success'=>false,'message'=>'Method not allowed']);
}