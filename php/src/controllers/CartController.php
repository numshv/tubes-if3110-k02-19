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
        
        $cartSummary = [
            'total_item' => 0,
            'total_price' => 0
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