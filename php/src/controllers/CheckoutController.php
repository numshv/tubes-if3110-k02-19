<?php
require_once __DIR__ . '/../model/Cart.php';
require_once __DIR__ . '/../model/User.php';
require_once __DIR__ . '/../model/Order.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class CheckoutController {
    private $db;
    private $cartModel;
    private $userModel;
    private $productModel; 
    private $orderModel;   

    public function __construct() {
        $this->db = getDatabase();
        $this->cartModel = new Cart();
        $this->userModel = new User();
        $this->productModel = new Product(); 
        $this->orderModel = new Order();   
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
                    'store_total' => 0,
                    'store_id' => $item['store_id']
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
            'address' => $userData['address'],
            'grouped_items' => $groupedItems
        ];

        require __DIR__ . '/../pages/checkout.php';
    }

    public function process() {
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
            $this->redirect('/login', 'Sesi Anda telah berakhir. Silakan login kembali.', 'error');
            return;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/cart');
            return;
        }

        $checkoutData = $_SESSION['checkout_data'] ?? null;
        $shippingAddress = trim($_POST['shipping_address'] ?? '');
        $userId = $_SESSION['user_id'];

        if (empty($checkoutData) || empty($shippingAddress)) {
            $this->redirect('/cart', 'Data checkout tidak lengkap atau sesi berakhir.', 'error');
            return;
        }

        $grandTotal = $checkoutData['grand_total'];
        $groupedItems = $checkoutData['grouped_items'];
        $cartItemIds = $checkoutData['item_ids'];

        try {
            $this->db->beginTransaction();

            $userData = $this->userModel->findById($userId);
            if ($userData['balance'] < $grandTotal) {
                throw new Exception('Saldo Anda tidak mencukupi. Silakan top-up.');
            }

            $balanceSubtracted = $this->userModel->subtractBalance($userId, $grandTotal);
            if (!$balanceSubtracted || $balanceSubtracted->rowCount() === 0) {
                throw new Exception('Gagal mengurangi saldo. Saldo mungkin tidak cukup.');
            }

            foreach ($groupedItems as $storeName => $storeData) {
                
                $orderId = $this->orderModel->createOrder(
                    $userId,
                    $storeData['store_id'],
                    $storeData['store_total'],
                    $shippingAddress
                );
                if (!$orderId) {
                    throw new Exception('Gagal membuat order untuk toko ' . $storeName);
                }

                foreach ($storeData['items'] as $item) {
                    
                    $stockReduced = $this->productModel->reduceStock($item['product_id'], $item['quantity']);
                    if (!$stockReduced) {
                        throw new Exception('Stok untuk "' . $item['product_name'] . '" tidak lagi mencukupi.');
                    }

                    $this->orderModel->createOrderItem(
                        $orderId,
                        $item['product_id'],
                        $item['quantity'],
                        $item['product_price'] 
                    );
                }
            }

            $this->cartModel->removeItemsByIds($userId, $cartItemIds);
            $this->db->commit();
            unset($_SESSION['checkout_data']);
            $this->redirect('/order-history', 'Checkout berhasil! Pesanan Anda sedang diproses.', 'success');

        } catch (Exception $e) {
            // $logFile = __DIR__ . '/../logs/cart_debug.log';
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            
            error_log('Checkout Gagal: ' . $e->getMessage());
            // $msg = $e->getMessage();
            // file_put_contents($logFile, "\n[$msg]\n", FILE_APPEND);
            $this->redirect('/checkout/error', $e->getMessage(), 'error');
        }
    }

    private function redirect($url, $message = null, $messageType = 'success') {
        if ($message) {
            $_SESSION['toast_message'] = ['message' => $message, 'type' => $messageType];
        }
        header('Location: ' . $url);
        exit;
    }
}
?>