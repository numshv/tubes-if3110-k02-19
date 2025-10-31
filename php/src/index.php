<?php

session_start();

$request_uri = explode('?', $_SERVER['REQUEST_URI'], 2)[0];

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/UserController.php';
require_once __DIR__ . '/controllers/StoreController.php';
require_once __DIR__ . '/controllers/CartController.php';

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

$productController = new ProductController();
$userController = new UserController();
$storeController = new StoreController();
$cartController = new CartController();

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
  case 'cart':
    $cartController->index();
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
  
  case 'cart/add':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
          $cartController->add();
    } else {
          header('Location: /'); 
          exit;
    }
    break;

  case 'cart/update':
    $cartController->update();
    break;
    
  case 'cart/delete':
    $cartController->delete();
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