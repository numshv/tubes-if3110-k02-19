<?php

session_start();
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ProductDiscoveryController.php';

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

switch($path) {
  case '':
    require __DIR__ . '/pages/home.php';
    break;
  case 'products':
    $homeController = new ProductDiscoveryController();
    $homeController->getAllProducts();
    break;
  case 'products/search':
    $homeController = new ProductDiscoveryController();
    $homeController->searchProducts();
    break;
  case 'products/category':
    $homeController = new ProductDiscoveryController();
    $homeController->filterByCategory();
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
  case 'auth/logout':
    $authController = new AuthController();
    $authController->logout();
    break;

  default:
    http_response_code(404);
    echo '<h1>404 Not Found</h1>';
    break;
}

?>