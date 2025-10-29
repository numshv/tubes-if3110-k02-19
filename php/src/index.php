<?php

session_start();

$request_uri = explode('?', $_SERVER['REQUEST_URI'], 2)[0];

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ProductDiscoveryController.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/UserController.php';
require_once __DIR__ . '/controllers/StoreController.php';

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

$productController = new ProductController();
$userController = new UserController();
$storeController = new StoreController();

switch($path) {
  case '':
    require __DIR__ . '/pages/home.php';
    break;
  case 'products':
    $homeController = new ProductDiscoveryController();
    $homeController->getAllProducts();
    break;
  case 'products/categories':
    $homeController = new ProductDiscoveryController();
    $homeController->getCategories();
    break;
  case 'products/filter':
    $homeController = new ProductDiscoveryController();
    $homeController->getFilteredProducts();
    break;
  case 'products':
    $homeController = new ProductDiscoveryController();
    $homeController->getAllProducts();
    break;
  case 'products/categories':
    $homeController = new ProductDiscoveryController();
    $homeController->getCategories();
    break;
  case 'products/filter':
    $homeController = new ProductDiscoveryController();
    $homeController->getFilteredProducts();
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
  
  case (preg_match('#^/store/(\d+)$#', $request_uri, $matches) ? true : false):
    $storeId = $matches[1];
    $storeController->show($storeId);
    break;

  case 'logout':
    $authController = new AuthController();
    $authController->logout();
    break;

  default:
    if (preg_match('#^/product/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        $productController->show($productId);
    } else {
        echo '<h1>Error 404</h1>';
    }
    break;
}

?>