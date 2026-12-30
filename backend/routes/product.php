<?php

require_once __DIR__ . '/../Controllers/ProductController.php';
require_once __DIR__ . '/../Middleware/AuthMiddleware.php';

$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$userId = AuthMiddleware::authenticate();
$productController = new ProductController();

if (preg_match('#^/api/businesses/([0-9]+)/products/(preview-import|import)$#', $uri, $m)) {
    $businessId = (int)$m[1];
    AuthMiddleware::requireBusinessRole($businessId, $userId, ['Owner', 'Manager']);
    if ($method !== 'POST') {
        http_response_code(405);
        echo json_encode(['success'=>false, 'message'=>'Method not allowed']);
    } else {
        require_once __DIR__ . '/../Controllers/ProductImportController.php';
        $import = new ProductImportController();
        if ($m[2] === 'preview-import') $import->preview();
        else $import->save($businessId, (int)$userId);
    }
    return;
}

// Routes for the product collection
if (preg_match('#^/api/businesses/([0-9]+)/products$#', $uri, $matches)) {

    $businessId = (int) $matches[1];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $productController->index($businessId);

    } elseif ($method === 'POST') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $productController->store($businessId);

    } else {

        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

// Routes for an individual product
} elseif (preg_match('#^/api/businesses/([0-9]+)/products/([0-9]+)$#', $uri, $matches)) {

    $businessId = (int) $matches[1];
    $productId = (int) $matches[2];

    if ($method === 'GET') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager', 'Employee']
        );

        $productController->show($businessId, $productId);

    } elseif ($method === 'PUT') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner', 'Manager']
        );

        $productController->update($businessId, $productId);

    } elseif ($method === 'DELETE') {

        AuthMiddleware::requireBusinessRole(
            $businessId,
            $userId,
            ['Owner']
        );

        $productController->destroy($businessId, $productId);

    } else {

        http_response_code(405);
        echo json_encode([
            "success" => false,
            "message" => "Method not allowed"
        ]);
    }

} else {

    http_response_code(404);
    echo json_encode([
        "success" => false,
        "message" => "Product route not found"
    ]);
}
