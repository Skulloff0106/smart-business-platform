<?php

require_once __DIR__ . '/../Controllers/AttendanceController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$userId = (int) AuthMiddleware::authenticate();
$attendanceController = new AttendanceController();

if (!preg_match('#^/api/businesses/([0-9]+)/attendance(?:/(check-in|check-out|mark))?$#', $uri, $matches)) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Attendance route not found']);
    exit;
}

$businessId = (int)$matches[1];
$action = $matches[2] ?? '';
$role = AuthMiddleware::requireBusinessRole($businessId, $userId, ['Owner', 'Manager', 'Employee']);

if ($method === 'GET' && $action === '') {
    $attendanceController->index($businessId, $userId, $role);
} elseif ($method === 'POST' && $action === 'check-in') {
    $attendanceController->checkIn($businessId, $userId);
} elseif ($method === 'POST' && $action === 'check-out') {
    $attendanceController->checkOut($businessId, $userId);
} elseif ($method === 'POST' && $action === 'mark' && in_array($role, ['owner', 'manager'], true)) {
    $attendanceController->mark($businessId, $userId);
} elseif ($method === 'POST' && $action === 'mark') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Only owners and managers can manage attendance']);
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}
