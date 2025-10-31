<?php

session_start();

$request_uri = explode('?', $_SERVER['REQUEST_URI'], 2)[0];

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/UserController.php';
require_once __DIR__ . '/controllers/SellerController.php';
require_once __DIR__ . '/controllers/OrderController.php';

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

$productController = new ProductController();
$userController = new UserController();

switch($path) {
  case '':
    $productController->index();
    break;
  case 'login':
    require __DIR__ . '/pages/auth/login.php';
    break;
  case 'register':
    require __DIR__ . '/pages/auth/register.php';
    break;  
  case 'auth/login':
    $authController = new AuthController();
    $authController->login();
    break;
  case 'auth/register/buyer':
    $authController = new AuthController();
    $authController->registerBuyer();
    break;
  case 'auth/register/seller':
    $authController = new AuthController();
    $authController->registerSeller();
    break;

  case 'balance/topup':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $userController->topUpBalance(); 
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  case 'logout':
    $authController = new AuthController();
    $authController->logout();
    break;

  case 'dashboard':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $controller = new SellerController();
        $controller->showDashboard();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  case 'dashboard/stats':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $controller = new SellerController();
        $controller->getDashboardStats();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  case 'dashboard/export':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $controller = new SellerController();
        $controller->exportPerformance();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;  case 'store/update':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $controller = new SellerController();
        $controller->updateStoreInfo();
    }
    break;
  case 'products/add':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $productController->add();
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $productController->create();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  case 'products':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $productController->manage();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  case 'orders':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $orderController = new OrderController();
        $orderController->manage();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  case 'orders/data':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $orderController = new OrderController();
        $orderController->getOrders();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  case 'orders/counts':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $orderController = new OrderController();
        $orderController->getOrderCounts();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  default:
    if (preg_match('#^/product/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        $productController->show($productId);
    } elseif (preg_match('#^/products/delete/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        $productController->delete($productId);
    } elseif (preg_match('#^/products/edit/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $productController->edit($productId);
        } else {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
        }    } elseif (preg_match('#^/products/update/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $productController->update($productId);
        } else {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
        }
    } elseif (preg_match('#^/orders/detail/(\d+)$#', $request_uri, $matches)) {
        $orderId = $matches[1];
        $orderController = new OrderController();
        $orderController->getOrderDetail($orderId);
    } elseif (preg_match('#^/orders/approve/(\d+)$#', $request_uri, $matches)) {
        $orderId = $matches[1];
        $orderController = new OrderController();
        $orderController->approve($orderId);
    } elseif (preg_match('#^/orders/reject/(\d+)$#', $request_uri, $matches)) {
        $orderId = $matches[1];
        $orderController = new OrderController();
        $orderController->reject($orderId);
    } elseif (preg_match('#^/orders/set-delivery/(\d+)$#', $request_uri, $matches)) {
        $orderId = $matches[1];
        $orderController = new OrderController();
        $orderController->setDelivery($orderId);
    } else {
        echo '<h1>Error 404</h1>';
    }
    break;
}

?>