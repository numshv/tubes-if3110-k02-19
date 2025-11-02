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

        if (isset($_SESSION['checkout_data'])) {
            unset($_SESSION['checkout_data']);
            $this->redirect('/cart', 'Sesi checkout telah berakhir. Silakan pilih item kembali.', 'info');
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

        // Generate one-time checkout token
        $checkoutToken = bin2hex(random_bytes(16));
        
        $_SESSION['checkout_data'] = [
            'item_ids' => $selectedItemIds,
            'grand_total' => $grandTotal,
            'address' => $userData['address'],
            'grouped_items' => $groupedItems,
            'checkout_token' => $checkoutToken, // Store token in session
            'created_at' => time() // Timestamp untuk expiry check
        ];

        require __DIR__ . '/../pages/checkout.php';
    }

    public function process() {
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
            echo json_encode([
                'status' => 'error',
                'message' => 'Sesi Anda telah berakhir. Silakan login kembali.',
                'redirect' => '/login'
            ]);
            exit;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/cart');
            return;
        }

        $checkoutData = $_SESSION['checkout_data'] ?? null;
        $submittedToken = $_POST['checkout_token'] ?? '';
        $shippingAddress = trim($_POST['shipping_address'] ?? '');
        $userId = $_SESSION['user_id'];

        // Validasi checkout data exists
        if (empty($checkoutData) || empty($shippingAddress)) {
            echo json_encode([
                'status' => 'error',
                'message' => 'Data checkout tidak lengkap atau sesi berakhir.',
                'redirect' => '/cart'
            ]);
            exit;
        }

        // // Validasi one-time token
        // $storedToken = $checkoutData['checkout_token'] ?? '';
        // if (empty($submittedToken) || $submittedToken !== $storedToken) {
        //     echo json_encode([
        //         'status' => 'error',
        //         'message' => 'Sesi checkout tidak valid. Silakan mulai dari keranjang.',
        //         'redirect' => '/cart'
        //     ]);
        //     exit;
        // }

        // // Validasi token expiry (15 menit)
        // $tokenAge = time() - ($checkoutData['created_at'] ?? 0);
        // if ($tokenAge > 900) { // 15 menit = 900 detik
        //     unset($_SESSION['checkout_data']);
        //     echo json_encode([
        //         'status' => 'error',
        //         'message' => 'Sesi checkout telah berakhir. Silakan mulai dari keranjang.',
        //         'redirect' => '/cart'
        //     ]);
        //     exit;
        // }

        $grandTotal = $checkoutData['grand_total'];
        $groupedItems = $checkoutData['grouped_items'];
        $cartItemIds = $checkoutData['item_ids'];

        try {
            $this->db->beginTransaction();

            // VALIDASI 1: Cek balance mencukupi
            $userData = $this->userModel->findById($userId);
            if ($userData['balance'] < $grandTotal) {
                throw new Exception('Saldo Anda tidak mencukupi. Silakan top-up.');
            }

            // VALIDASI 2: Re-check semua produk sebelum proses
            $validationErrors = [];
            foreach ($groupedItems as $storeName => $storeData) {
                foreach ($storeData['items'] as $item) {
                    $currentProduct = $this->productModel->getProductById($item['product_id']);
                    
                    // Cek apakah produk masih ada (tidak dihapus)
                    if (!$currentProduct || $currentProduct['deleted_at'] !== null) {
                        $validationErrors[] = 'Produk "' . htmlspecialchars($item['product_name']) . '" sudah tidak tersedia. Seller telah menghapus produk ini.';
                        continue;
                    }
                    
                    // Cek apakah stok mencukupi
                    if ($currentProduct['stock'] < $item['quantity']) {
                        if ($currentProduct['stock'] == 0) {
                            $validationErrors[] = 'Produk "' . htmlspecialchars($item['product_name']) . '" sudah habis (stok: 0). Mohon hapus dari keranjang.';
                        } else {
                            $validationErrors[] = 'Stok "' . htmlspecialchars($item['product_name']) . '" tidak mencukupi. Stok tersisa: ' . $currentProduct['stock'] . ', Anda ingin beli: ' . $item['quantity'] . '.';
                        }
                    }
                }
            }

            // Jika ada error validasi, kirim response error
            if (!empty($validationErrors)) {
                $this->db->rollBack();
                echo json_encode([
                    'status' => 'error',
                    'message' => implode(' | ', $validationErrors),
                    'validation_error' => true
                ]);
                exit;
            }

            // Proses checkout jika semua validasi lolos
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
            
            // PENTING: Hapus checkout data setelah sukses
            unset($_SESSION['checkout_data']);
            
            echo json_encode([
                'status' => 'success',
                'message' => 'Checkout berhasil! Pesanan Anda sedang diproses.',
                'redirect' => '/order-history'
            ]);
            exit;

        } catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            
            error_log('Checkout Gagal: ' . $e->getMessage());
            echo json_encode([
                'status' => 'error',
                'message' => $e->getMessage()
            ]);
            exit;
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