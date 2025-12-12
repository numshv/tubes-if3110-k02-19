<?php

session_start();

$request_uri = explode('?', $_SERVER['REQUEST_URI'], 2)[0];

require_once __DIR__ . '/includes/utils.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ProductDiscoveryController.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/UserController.php';
require_once __DIR__ . '/controllers/StoreDetailController.php';
require_once __DIR__ . '/controllers/OrderController.php';
require_once __DIR__ . '/controllers/CartController.php';
require_once __DIR__ . '/controllers/CheckoutController.php';
require_once __DIR__ . '/controllers/SellerController.php';
require_once __DIR__ . '/controllers/OrderController.php';
require_once __DIR__ . '/controllers/ChatController.php';
require_once __DIR__ . '/controllers/SessionController.php';
require_once __DIR__ . '/controllers/PaymentController.php';
require_once __DIR__ . '/controllers/ReviewController.php';
require_once __DIR__ . '/controllers/AuctionController.php';

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

file_put_contents('debug.log', date('Y-m-d H:i:s') . " - Path: '$path'" . PHP_EOL, FILE_APPEND);
file_put_contents('debug.log', "Request URI: " . $_SERVER['REQUEST_URI'] . PHP_EOL, FILE_APPEND);
file_put_contents('debug.log', "Method: " . $_SERVER['REQUEST_METHOD'] . PHP_EOL . PHP_EOL, FILE_APPEND);

$productController = new ProductController();
$userController = new UserController();
$storeDetailController = new StoreDetailController();
$authController = new AuthController();
$orderController = new OrderController();
$productDiscoveryController = new ProductDiscoveryController();
$cartController = new CartController();
$CheckoutController = new CheckoutController();
$chatController = new ChatController();
$sessionController = new SessionController();
$paymentController = new PaymentController();
$reviewController = new ReviewController();
$auctionController = new AuctionController();

if (isset($_SESSION['checkout_data']) && !in_array($path, ['checkout', 'checkout/process']) && 
    strpos($path, 'api/') !== 0) {
    unset($_SESSION['checkout_data']);
}

switch($path) {
  case '':
    if (isLoggedIn() && $_SESSION['user_role'] === 'SELLER') {
        header('Location: /dashboard');
        break;
    }
    require __DIR__ . '/pages/home.php';
    break;
  case 'product-discovery':
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
      redirectToError(405, 'Method dilarang');
    } 
    $productDiscoveryController->getAllProducts();
    break;
  case 'product-discovery/categories':
    $productDiscoveryController->getCategories();
    break;
  case 'product-discovery/filter':
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
      redirectToError(405, 'Method dilarang');
    }
    $productDiscoveryController->getFilteredProducts();
    break;
    
  case 'api/session/check':
    header('Content-Type: application/json');
    $sessionController->checkSession();
    break;
    
  case 'api/chat/start':
    header('Content-Type: application/json');
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $chatController->startChat();
    } else {
      http_response_code(405);
      echo json_encode(['error' => 'Method not allowed']);
    }
    break;
    
  case 'api/chat/unread-count':
    header('Content-Type: application/json');
    $chatController->getUnreadCount();
    break;  case 'api/chat/feature-status':
    header('Content-Type: application/json');
    $chatController->checkFeatureStatus();
    break;
    
  case 'api/payment/client-key':
    header('Content-Type: application/json');
    $paymentController->getClientKey();
    break;
    
  case 'api/payment/create-topup':
    header('Content-Type: application/json');
    $paymentController->createTopUpTransaction();
    break;
    
  case 'api/payment/notification':
    header('Content-Type: application/json');
    $paymentController->handleNotification();
    break;
    
  case 'api/payment/status':
    header('Content-Type: application/json');
    $paymentController->checkPaymentStatus();
    break;
    
  case 'chat':
    if (!isLoggedIn()) {
      header('Location: /login');
      exit;
    }
    header('Location: /app/chat');
    exit;
    break;
        
  case 'auction':
    if (!isLoggedIn()){
      header('Location: /login');
      exit;
    }
    header('Location: /app/auction');
    exit;
    break; 
  
  case 'auction/create':
    $auctionController->create();
    break;
  
  case (preg_match('#^auction/(\d+)$#', $path, $matches) ? true : false):
    $auctionId = $matches[1];
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $auctionController->getDetail($auctionId);
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  
  case 'auction/cancel': 
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $auctionController->cancel();
    }
    break;

  case 'auction/stop': 
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $auctionController->stop();
    }
    break;
  
  case 'auction/list':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
      $auctionController->getList();
    } else {
      http_response_code(405);
      echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;

  case 'auction/status':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $auctionController->checkAuctionStatus();
    } else {
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  
  case (preg_match('#^auction/(\d+)/bids$#', $path, $matches) ? true : false):
    $auctionId = $matches[1];
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $auctionController->getBids($auctionId);
    }
    break;

  case 'login':
    if (isLoggedIn()) {
      header('Location: /');
      exit;
    }
    require __DIR__ . '/pages/auth/login.php';
    break;
  case 'register':
    if (isLoggedIn()) {
      header('Location: /');
      exit;
    }
    require __DIR__ . '/pages/auth/register.php';
    break;  
    
  case 'cart':
    $cartController->index();
    break; 
  
  case 'api/cart/count':
    header('Content-Type: application/json');
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $cartController->getCartItemCountApi();
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
    break;
    
  case 'checkout':
    $CheckoutController->index();
    break; 

  case 'checkout/process':
    $CheckoutController->process();
    break;

  case 'feature-disabled':
    require __DIR__ . '/pages/feature_disabled.php';
    break;
   
  case 'auth/login':
    $authController->login();
    break;
  case 'auth/register/buyer':
    $authController->registerBuyer();
    break;
  case 'auth/register/seller':
    $authController->registerSeller();
    break;
  case 'profile':
    $userController->showProfile();
    break;
  case 'profile/update':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $userController->updateUserProfile();
    } else {
      redirectToError(405, 'Method dilarang');
    }
    break;
  case 'profile/change-password':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $userController->updatePassword();
    } else { 
      redirectToError(405, 'Method dilarang.');
    }
    break;
  case 'balance/topup':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $userController->topUpBalance(); 
    } else {
        redirectToError(405, 'Method dilarang.');
    }
    break;
  case 'order-history':
    $orderController->showOrderHistory();
    break;
  case 'order-history/detail':
    $orderController->getOrderDetails();
    break;
  case 'order-history/filter':
    $orderController->filterOrders();
    break;
  case 'order-history/mark-received':
    $orderController->markAsReceived();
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
    $storeDetailController->show($storeId); 
    break;

  case (preg_match('#^/store/(\d+)/filter$#', $request_uri, $matches) ? true : false):
    $storeId = $matches[1];
    $storeDetailController->getFilteredProducts($storeId);
    break;

  case (preg_match('#^/store/(\d+)/categories$#', $request_uri, $matches) ? true : false):
    $storeId = $matches[1];
    $storeDetailController->getCategoriesForStore($storeId);
    break;

  case 'logout':
    $authController->logout();
    break;

  case 'error':
    require __DIR__ . '/pages/error.php';
    break;

  case 'dashboard':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $sellerController = new SellerController();
        $sellerController->showDashboard();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  case 'dashboard/stats':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $sellerController = new SellerController();
        $sellerController->getDashboardStats();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;
  case 'dashboard/export':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $sellerController = new SellerController();
        $sellerController->exportPerformance();
    } else {
        http_response_code(405); 
        echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    }
    break;  case 'store/update':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $sellerController = new SellerController();
        $sellerController->updateStoreInfo();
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

  case 'admin/login':
    if (isLoggedIn() && ($_SESSION['user_role'] ?? '') === 'ADMIN') {
        header('Location: /app/admin/dashboard');
        exit;
    } else if (isLoggedIn() && ($_SESSION['user_role'] ?? '' != 'ADMIN')) {
        redirectToError(403, 'Akses ditolak');
        exit;
    }

    header('Location: /app/admin/login');
    exit;
  case 'api/reviews/list':
    $reviewController->getReviews();
    break;
        
  case 'api/reviews/submit':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $reviewController->submit();
    } else {
        http_response_code(405);
    }
    break;

  case 'api/seller/reviews':
    $reviewController->getProductReviews();
    break;

  case 'api/seller/reviews/reply':
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $reviewController->replyToReview();
    } else {
        http_response_code(405);
    }
    break;

  default:    
    if (preg_match('#^/product/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        // If seller, redirect to edit page instead of product detail
        if (isLoggedIn() && $_SESSION['user_role'] === 'SELLER') {
            header("Location: /products/edit/{$productId}");
            exit;
        }
        $productController->show($productId);
    } elseif (preg_match('#^/products/reviews/(\d+)$#', $request_uri, $matches)) {
        $productId = $matches[1];
        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            redirectToError(403, 'Akses ditolak');
            exit;
        }
        $product = $productController->getProductById($productId);
        if (!$product || $product['store_id'] != $_SESSION['store_id']) {
            redirectToError(404, 'Produk tidak ditemukan');
            exit;
        }
        require __DIR__ . '/pages/seller/product_reviews.php';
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
        redirectToError(404, 'Halaman yang Anda cari tidak ditemukan');
    }
    break;
}

?>