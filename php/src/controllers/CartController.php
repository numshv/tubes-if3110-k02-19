<?php
require_once __DIR__ . '/../model/Cart.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class CartController {
    private $db;
    private $cartModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->cartModel = new Cart();
    }

    public function index() {
        $logFile = __DIR__ . '/../logs/cart_debug.log';
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Login untuk melihat keranjang Anda.', 'error');
             return;
        }
        
        $userId = $_SESSION['user_id'];
        
        $cartItems = $this->cartModel->getCartItemsByUserId($userId); 

        error_log("Cart items fetched: " . count($cartItems));
        $counted = count($cartItems);
        file_put_contents($logFile, "\nfetched cart items [$counted]\n", FILE_APPEND);
        
        $groupedCart = [];
        $totalItem = 0;
        $totalPrice = 0;

        foreach ($cartItems as $item) {
            // 1. Cek ketersediaan produk (Toko diasumsikan selalu tersedia)
            $isProductAvailable = $item['product_id'] && !$item['product_deleted_at'] && $item['product_stock'] > 0;
            
            // 2. Ketersediaan item HANYA bergantung pada produk
            $item['is_available'] = $isProductAvailable;
            
            // 3. Setel pesan status HANYA untuk produk
            if (!$isProductAvailable) {
                if ($item['product_deleted_at']) {
                    $item['status_message'] = 'Produk tidak tersedia';
                } else if ($item['product_stock'] <= 0) {
                    $item['status_message'] = 'Stok habis';
                } else if (!$item['product_id']) {
                     $item['status_message'] = 'Produk telah dihapus';
                } else {
                    $item['status_message'] = 'Produk tidak tersedia';
                }
            } else {
                $item['status_message'] = null;
            }

            // 4. Hitung total HANYA untuk item yang tersedia
            if ($item['is_available']) {
                $totalItem += $item['quantity'];
                $totalPrice += $item['quantity'] * $item['product_price'];
            }
            
            // 5. Asumsikan store_name selalu ada
            $storeName = $item['store_name'];
            
            // 6. Buat struktur data yang lebih sederhana (tanpa 'is_store_available')
            if (!isset($groupedCart[$storeName])) {
                $groupedCart[$storeName] = [
                    'items' => []
                ];
            }
            
            $groupedCart[$storeName]['items'][] = $item;
        }
        
        $cartSummary = [
            'total_item' => $totalItem,
            'total_price' => $totalPrice
        ];
        
        require __DIR__ . '/../pages/cart.php';
    }

    public function add() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/'); 
            return;
        }
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Login sebagai Buyer untuk menambah keranjang.', 'error');
             return;
        }

        $productId = $_POST['product_id'] ?? null;
        $quantity = $_POST['quantity'] ?? 0;
        $userId = $_SESSION['user_id'];

        $isAjax = isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false;

        if (empty($productId) || !is_numeric($productId) || $quantity <= 0 || !is_numeric($quantity)) {
            if ($isAjax) {
                $this->jsonResponse(400, 'error', 'Data tidak valid.');
            } else {
                $this->redirectBackWithError('Data tidak valid.');
            }
            return;
        }

        $result = $this->cartModel->addItem($userId, (int)$productId, (int)$quantity);

        if ($result['success']) {
            if ($isAjax) {
                $newCartCount = $this->cartModel->getCartItemCount($userId);
                $this->jsonResponse(200, 'success', $result['message'], ['new_cart_count' => $newCartCount]);
            } else {
                $this->redirectBackWithSuccess($result['message']);
            }
        } else {
            if ($isAjax) {
                $this->jsonResponse(400, 'error', $result['message']);
            } else {
                $this->redirectBackWithError($result['message']);
            }
        }
    }

    public function update() {
        $this->handleAjaxRequest(function($userId) {
            $cartItemId = $_POST['cart_item_id'] ?? null;
            $quantity = $_POST['quantity'] ?? null;

            if (empty($cartItemId) || $quantity === null || !is_numeric($cartItemId) || !is_numeric($quantity)) {
                return ['success' => false, 'message' => 'Data tidak valid.'];
            }
            
            return $this->cartModel->updateItemQuantity((int)$userId, (int)$cartItemId, (int)$quantity);
        });
    }

    public function delete() {
        $this->handleAjaxRequest(function($userId) {
            $cartItemId = $_POST['cart_item_id'] ?? null;

            if (empty($cartItemId) || !is_numeric($cartItemId)) {
                return ['success' => false, 'message' => 'Item ID tidak valid.'];
            }
            
            return $this->cartModel->removeItem((int)$userId, (int)$cartItemId);
        }); 
    }

    private function handleAjaxRequest(callable $action) {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->jsonResponse(405, 'error', 'Method not allowed.');
            return;
        }
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
            $this->jsonResponse(401, 'error', 'Login sebagai Buyer diperlukan.');
            return;
        }

        try {
            $userId = $_SESSION['user_id'];
            $result = $action($userId);

            if ($result['success']) {
                $this->jsonResponse(200, 'success', $result['message'], $result['data'] ?? []);
            } else {
                $this->jsonResponse(400, 'error', $result['message']);
            }
        } catch (Exception $e) {
            error_log('Cart AJAX error: ' . $e->getMessage());
            $this->jsonResponse(500, 'error', 'Terjadi kesalahan server.');
        }
    }

    private function redirect($url, $message = null, $messageType = 'success') {
        if ($message) {
            $_SESSION['flash_message'] = ['message' => $message, 'type' => $messageType];
        }
        header('Location: ' . $url);
        exit;
    }

    private function redirectBackWithError($message) {
        $referer = $_SERVER['HTTP_REFERER'] ?? '/';
        $this->redirect($referer, $message, 'error');
    }
    
    private function redirectBackWithSuccess($message) {
        $referer = $_SERVER['HTTP_REFERER'] ?? '/';
        $this->redirect($referer, $message, 'success');
    }

    private function jsonResponse($code, $status, $message, $data = []) {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode(array_merge([
            'status' => $status,
            'message' => $message
        ], $data));
        exit;
    }
}
?>