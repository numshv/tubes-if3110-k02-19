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
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Login untuk melihat keranjang Anda.', 'error');
             return;
        }
        
        $userId = $_SESSION['user_id'];
        
        $cartItems = $this->cartModel->getCartItemsByUserId($userId); 
        
        $groupedCart = [];
        $totalItem = 0;
        $totalPrice = 0;

        foreach ($cartItems as $item) {
            $isProductAvailable = $item['product_id'] && !$item['product_deleted_at'] && $item['product_stock'] > 0;
            $isStoreAvailable = $item['store_id']; // Asumsi toko tidak di-soft-delete, jika bisa, cek juga
            $item['is_available'] = $isProductAvailable && $isStoreAvailable;
            
            if (!$isStoreAvailable) {
                $item['status_message'] = 'Toko tidak tersedia';
            } else if (!$isProductAvailable) {
                $item['status_message'] = 'Produk tidak tersedia';
            } else {
                $item['status_message'] = null;
            }

            if ($item['is_available']) {
                $totalItem += $item['quantity'];
                $totalPrice += $item['quantity'] * $item['product_price'];
            }
            
            $storeName = $item['store_name'] ?? 'Toko Lainnya'; 
            $groupedCart[$storeName][] = $item;
        }
        
        $cartSummary = [
            'total_item' => $totalItem,
            'total_price' => $totalPrice
        ];
        
        require __DIR__ . '/../pages/cart.php';
    }

    public function add() {
        // cek method and login
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/'); 
            return;
        }
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Login sebagai Buyer untuk menambah keranjang.', 'error');
             return;
        }

        // ambil data dari form
        $productId = $_POST['product_id'] ?? null;
        $quantity = $_POST['quantity'] ?? 0;
        $userId = $_SESSION['user_id'];

        $isAjax = isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false;

        // validasi input
        if (empty($productId) || !is_numeric($productId) || $quantity <= 0 || !is_numeric($quantity)) {
            if ($isAjax) {
                $this->jsonResponse(400, 'error', 'Data tidak valid.');
            } else {
                $this->redirectBackWithError('Data tidak valid.');
            }
            return;
        }

        // tambahin
        $result = $this->cartModel->addItem($userId, (int)$productId, (int)$quantity);

        // redirect
        if ($result['success']) {
            if ($isAjax) {
                // Get updated cart count to send back
                $newCartCount = $this->cartModel->getCartItemCount($userId); // Assumes you move this function to Cart.php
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
            
            // Panggil model untuk update
            return $this->cartModel->updateItemQuantity((int)$userId, (int)$cartItemId, (int)$quantity);
        });
    }

    public function delete() {
        $this->handleAjaxRequest(function($userId) {
            $cartItemId = $_POST['cart_item_id'] ?? null;

            if (empty($cartItemId) || !is_numeric($cartItemId)) {
                return ['success' => false, 'message' => 'Item ID tidak valid.'];
            }
            
            // Panggil model untuk hapus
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
            $result = $action($userId); // Jalankan aksi (update/delete)

            if ($result['success']) {
                // FIX: Flatten data structure
                $responseData = array_merge(
                    ['status' => 'success', 'message' => $result['message']],
                    $result['data'] ?? []
                );
                
                http_response_code(200);
                header('Content-Type: application/json');
                echo json_encode($responseData);
                exit;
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
        $referer = $_SERVER['HTTP_REFERER'] ?? '/'; // Ambil URL halaman sebelumnya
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