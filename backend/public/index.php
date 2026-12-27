<?php

$allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174"
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

header("Content-Type: application/json");

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method === "GET" && $uri === "/api/health") {

    echo json_encode([
        "success" => true,
        "message" => "Backend API is running",
        "status" => "healthy"
    ]);

} elseif (
    $method === "POST" &&
    ($uri === "/api/register" || $uri === "/api/login" || $uri === "/api/logout")
) {

    require_once __DIR__ . '/../src/routes/auth.php';

} elseif (
    ($method === "POST" && $uri === "/api/businesses") ||
    ($method === "PUT" && preg_match('#^/api/businesses/[0-9]+$#', $uri)) ||
    ($method === "GET" && (
        $uri === "/api/businesses" ||
        preg_match('#^/api/businesses/[0-9]+$#', $uri)
    ))
) {

    require_once __DIR__ . '/../src/routes/business.php';

} elseif (
    $method === "POST" &&
    $uri === "/api/account/password"
) {

    require_once __DIR__ . '/../src/routes/account.php';
} elseif (
    $method === "GET" &&
    $uri === "/api/profile"
) {

    require_once __DIR__ . '/../src/Middleware/AuthMiddleware.php';
    require_once __DIR__ . '/../src/Controllers/ProfileController.php';

    $userId = AuthMiddleware::authenticate();

    $profileController = new ProfileController();
    $profileController->show($userId);

} elseif (
    preg_match('#^/api/businesses/[0-9]+/products(?:/(?:[0-9]+|preview-import|import))?$#', $uri) &&
    in_array($method, ["GET", "POST", "PUT", "DELETE"], true)
) {

    require_once __DIR__ . '/../src/routes/product.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/suppliers(?:/[0-9]+)?$#', $uri) &&
    in_array($method, ["GET", "POST", "PUT", "DELETE"], true)
) {

    require_once __DIR__ . '/../src/routes/supplier.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/stock(?:/(?:in|out|movements))?$#', $uri) &&
    in_array($method, ["GET", "POST"], true)
) {

    require_once __DIR__ . '/../src/routes/stock.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/customers(?:/[0-9]+)?$#', $uri) &&
    in_array($method, ["GET", "POST", "PUT", "DELETE"], true)
) {

    require_once __DIR__ . '/../src/routes/customer.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/invoices(?:/[0-9]+(?:/(?:payments|returns))?)?$#', $uri) &&
    in_array($method, ["GET", "POST"], true)
) {

    require_once __DIR__ . '/../src/routes/invoice.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/employees(?:/(?:[0-9]+(?:/reset-password)?|import|preview-xlsx))?$#', $uri) &&
    in_array($method, ["GET", "POST", "PUT"], true)
) {

    require_once __DIR__ . '/../src/routes/employees.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/attendance(?:/(?:check-in|check-out|mark))?$#', $uri) &&
    in_array($method, ["GET", "POST"], true)
) {

    require_once __DIR__ . '/../src/routes/attendance.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/expenses(?:/[0-9]+)?$#', $uri) &&
    in_array($method, ["GET", "POST", "PUT", "DELETE"], true)
) {

    require_once __DIR__ . '/../src/routes/expense.php';

} elseif (
    preg_match("#^/api/businesses/[0-9]+/analytics/(products|inventory|forecast|anomalies)$#", $uri) &&
    $method === "GET"
) {

    require_once __DIR__ . '/../src/routes/analytics.php';

} elseif (
    preg_match("#^/api/businesses/[0-9]+/dashboard$#", $uri) &&
    $method === "GET"
) {

    require_once __DIR__ . '/../src/routes/dashboard.php';

} elseif (
    preg_match("#^/api/businesses/[0-9]+/reports/(sales|financial-summary|expenses|inventory-valuation|product-performance|sales/export|expenses/export|inventory-valuation/export|product-performance/export)$#", $uri) &&
    $method === "GET"
) {

    require_once __DIR__ . '/../src/routes/report.php';

} elseif (
    preg_match('#^/api/businesses/[0-9]+/assistant/query$#', $uri) &&
    $method === "POST"
) {

    require_once __DIR__ . '/../src/routes/assistant.php';
    exit;

} else {
    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Route not found"
    ]);
}

