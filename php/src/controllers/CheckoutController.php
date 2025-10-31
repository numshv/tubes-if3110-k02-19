<?php
require_once __DIR__ . '/../model/Cart.php';
require_once __DIR__ . '/../model/User.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class CheckoutController {
    private $cartModel;
    private $userModel;
    private $db;

    public function __construct() {
        $this->db = getDatabase();
        $this->cartModel = new Cart();
        $this->userModel = new User();
    }

    public function index() {
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Login untuk melakukan checkout.', 'error');
             return;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/cart', 'Pilih item dari keranjang Anda.', 'error');
            return;
        }

        $selectedItemIds = $_POST['selected_items'] ?? [];
        if (empty($selectedItemIds)) {
            $this->redirect('/cart', 'Tidak ada item yang dipilih.', 'error');
            return;
        }

        $userId = $_SESSION['user_id'];
        $userData = $this->userModel->findById($userId);
        
        $items = $this->cartModel->getCartItemsByIds($userId, $selectedItemIds);

        $groupedItems = [];
        $grandTotal = 0;
        $totalItemCount = 0;
        $validationError = null;

        foreach ($items as $item) {
            $isAvailable = $item['product_id'] && !$item['product_deleted_at'] && $item['product_stock'] > 0;
            
            if (!$isAvailable) {
                $validationError = 'Produk "' . htmlspecialchars($item['product_name']) . '" tidak lagi tersedia. Silakan kembali ke keranjang.';
                break;
            }
            if ($item['quantity'] > $item['product_stock']) {
                $validationError = 'Stok untuk "' . htmlspecialchars($item['product_name']) . '" tidak mencukupi (sisa ' . $item['product_stock'] . ').';
                break;
            }
            
            $storeName = $item['store_name'];
            if (!isset($groupedItems[$storeName])) {
                $groupedItems[$storeName] = [
                    'items' => [],
                    'store_total' => 0
                ];
            }
            
            $subtotal = $item['quantity'] * $item['product_price'];
            $groupedItems[$storeName]['items'][] = $item;
            $groupedItems[$storeName]['store_total'] += $subtotal;
            
            $grandTotal += $subtotal;
            $totalItemCount += $item['quantity'];
        }

        if ($validationError) {
            $this->redirect('/cart', $validationError, 'error');
            return;
        }

        $isBalanceSufficient = $userData['balance'] >= $grandTotal;
        $remainingBalance = $userData['balance'] - $grandTotal;

        $_SESSION['checkout_data'] = [
            'item_ids' => $selectedItemIds,
            'grand_total' => $grandTotal,
            'address' => $userData['address']
        ];

        require __DIR__ . '/../pages/checkout.php';
    }

    public function process() {
        echo "<h1>Memproses pembayaran... (Belum diimplementasi)</h1>";
    }


    private function redirect($url, $message = null, $messageType = 'success') {
        if ($message) {
            $_SESSION['flash_message'] = ['message' => $message, 'type' => $messageType];
        }
        header('Location: ' . $url);
        exit;
    }
}
?>