<?php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/Product.php'; 

class Cart {
    private $db;
    private $productModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->productModel = new Product(); 
    }

    /**
     * Menambah atau mengupdate item di keranjang pengguna.
     *
     * @param int $userId ID Buyer.
     * @param int $productId ID Produk.
     * @param int $quantity Jumlah yang ingin ditambah.
     * @return array Status ['success': bool, 'message': string]
     */
    public function addItem($userId, $productId, $quantity) {
        if ($quantity <= 0) {
            return ['success' => false, 'message' => 'Jumlah harus lebih dari 0.'];
        }

        try {
            // cek Stok Produk
            $product = $this->productModel->getProductById($productId);
            if (!$product) {
                return ['success' => false, 'message' => 'Produk tidak ditemukan.'];
            }
            $availableStock = $product['stock'];

            // cek item yang sudah ada di keranjang
            $sqlCheck = "SELECT cart_item_id, quantity FROM cart_item WHERE buyer_id = :user_id AND product_id = :product_id";
            $stmtCheck = $this->db->prepare($sqlCheck);
            $stmtCheck->execute([':user_id' => $userId, ':product_id' => $productId]);
            $existingItem = $stmtCheck->fetch(PDO::FETCH_ASSOC);

            $currentCartQuantity = $existingItem ? $existingItem['quantity'] : 0;
            $newTotalQuantity = $currentCartQuantity + $quantity;

            // validasi total kuantitas vs stok di toko
            if ($newTotalQuantity > $availableStock) {
                return ['success' => false, 'message' => 'Jumlah melebihi stok yang tersedia (' . $availableStock . ').'];
            }

            // mulai transaksi
            $this->db->beginTransaction();

            if ($existingItem) {
                // update kuantitas
                $sqlUpdate = "UPDATE cart_item SET quantity = :quantity, updated_at = NOW() WHERE cart_item_id = :cart_item_id";
                $stmtUpdate = $this->db->prepare($sqlUpdate);
                $stmtUpdate->execute([
                    ':quantity' => $newTotalQuantity,
                    ':cart_item_id' => $existingItem['cart_item_id']
                ]);
            } else {
                // iinsdert item baru
                $sqlInsert = "INSERT INTO cart_item (buyer_id, product_id, quantity, created_at, updated_at)
                            VALUES (:user_id, :product_id, :quantity, NOW(), NOW())";
                $stmtInsert = $this->db->prepare($sqlInsert);
                $stmtInsert->execute([
                    ':user_id' => $userId,
                    ':product_id' => $productId,
                    ':quantity' => $quantity // kuantitas awal saat insert
                ]);
            }

            // 5. commit transaksi
            $this->db->commit();
            return ['success' => true, 'message' => 'Produk berhasil ditambahkan ke keranjang.'];

        } catch (PDOException $e) {
            // rollback jika ada error DB
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log('Failed to add item to cart: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Gagal menambahkan produk ke keranjang.'];
        } catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log('General error adding item to cart: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Terjadi kesalahan.'];
        }
    }

    public function getCartItemCount($userId) {
        try {
            $sql = "SELECT COUNT(DISTINCT product_id) AS item_count 
                    FROM cart_item 
                    WHERE buyer_id = :user_id";

            $stmt = $this->db->prepare($sql);
            $stmt->execute([':user_id' => $userId]);

            $result = $stmt->fetch(PDO::FETCH_ASSOC);

            return $result ? (int)$result['item_count'] : 0;

        } catch (PDOException $e) {
            error_log('Failed to fetch cart item count: ' . $e->getMessage());
            return 0; 
        }
    }

    public function getQuantityOfItemInCart($userId, $productId) {
        try {
            $sql = "SELECT quantity FROM cart_item 
                    WHERE buyer_id = :user_id AND product_id = :product_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':user_id' => $userId, ':product_id' => $productId]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            return $result ? (int)$result['quantity'] : 0;

        } catch (PDOException $e) {
            error_log('Failed to fetch item quantity from cart: ' . $e->getMessage());
            return 0;
        }
    }

    // public function getCartItemsByUserId($userId){
    //     try{
    //         $sql = "SELECT 
    //                     ci.cart_item_id, 
    //                     ci.product_id, 
    //                     ci.quantity,
    //                     p.product_name,
    //                     p.price AS product_price,
    //                     p.main_image_path,
    //                     p.stock AS product_stock,
    //                     p.deleted_at AS product_deleted_at,
    //                     s.store_id,
    //                     s.store_name
    //                 FROM cart_item ci
    //                 LEFT JOIN product p ON ci.product_id = p.product_id
    //                 LEFT JOIN store s ON p.store_id = s.store_id
    //                 WHERE ci.buyer_id = :user_id
    //                 ORDER BY s.store_name, p.product_name"; 
            
    //         $stmt = $this->db->prepare($sql);
    //         $stmt->execute([':user_id' => $userId]);
            
    //         return $stmt->fetchAll(PDO::FETCH_ASSOC);

    //     } catch (PDOException $e) {
    //         error_log('Failed to fetch cart items by user ID:' . $e->getMessage());
    //         return [];
    //     }
    // }

    public function getCartItemsByUserId($userId){
        try{
            $sql = "SELECT 
                        ci.cart_item_id, 
                        ci.product_id, 
                        ci.quantity,
                        p.product_name,
                        p.price AS product_price,
                        p.main_image_path,
                        p.stock AS product_stock,
                        p.deleted_at AS product_deleted_at,
                        s.store_id,
                        s.store_name
                    FROM cart_item ci
                    LEFT JOIN product p ON ci.product_id = p.product_id
                    LEFT JOIN store s ON p.store_id = s.store_id
                    WHERE ci.buyer_id = :user_id
                    ORDER BY s.store_name, p.product_name"; 
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':user_id' => $userId]);
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);

        } catch (PDOException $e) {
            error_log('Failed to fetch cart items by user ID:' . $e->getMessage());
            return [];
        }
    }

        /**
     * Mengupdate kuantitas item tertentu di keranjang.
     *
     * @param int $userId ID Buyer.
     * @param int $cartItemId ID item keranjang (PK).
     * @param int $newQuantity Kuantitas baru.
     * @return array Status ['success': bool, 'message': string, 'data': array]
     */
    public function updateItemQuantity($userId, $cartItemId, $newQuantity) {
        // Buat file log sendiri
        $logFile = __DIR__ . '/../logs/cart_debug.log';
        $timestamp = date('Y-m-d H:i:s');
        
        file_put_contents($logFile, "\n=== UPDATE CART [$timestamp] ===\n", FILE_APPEND);
        file_put_contents($logFile, "User ID: $userId\n", FILE_APPEND);
        file_put_contents($logFile, "Cart Item ID: $cartItemId\n", FILE_APPEND);
        file_put_contents($logFile, "New Quantity: $newQuantity\n", FILE_APPEND);
        
        if ($newQuantity <= 0) {
            return $this->removeItem($userId, $cartItemId);
        }

        try {
            $sqlCheck = "SELECT product_id, quantity FROM cart_item WHERE cart_item_id = :cart_item_id AND buyer_id = :user_id";
            $stmtCheck = $this->db->prepare($sqlCheck);
            $stmtCheck->execute([':cart_item_id' => $cartItemId, ':user_id' => $userId]);
            $item = $stmtCheck->fetch();

            file_put_contents($logFile, "Existing item: " . json_encode($item) . "\n", FILE_APPEND);

            if (!$item) {
                file_put_contents($logFile, "ERROR: Item not found!\n", FILE_APPEND);
                return ['success' => false, 'message' => 'Item keranjang tidak ditemukan.'];
            }

            $product = $this->productModel->getProductById($item['product_id']);
            file_put_contents($logFile, "Product stock: " . ($product ? $product['stock'] : 'NOT FOUND') . "\n", FILE_APPEND);
            
            if (!$product) {
                return ['success' => false, 'message' => 'Produk tidak ditemukan.'];
            }
            $availableStock = $product['stock'];

            if ($newQuantity > $availableStock) {
                return ['success' => false, 'message' => 'Jumlah melebihi stok yang tersedia (' . $availableStock . ').'];
            }

            $sqlUpdate = "UPDATE cart_item SET quantity = :quantity, updated_at = NOW()
                        WHERE cart_item_id = :cart_item_id AND buyer_id = :user_id";
            
            $stmtUpdate = $this->db->prepare($sqlUpdate);
            $result = $stmtUpdate->execute([
                ':quantity' => $newQuantity,
                ':cart_item_id' => $cartItemId,
                ':user_id' => $userId
            ]);
            
            file_put_contents($logFile, "Update executed: " . ($result ? 'YES' : 'NO') . "\n", FILE_APPEND);
            file_put_contents($logFile, "Rows affected: " . $stmtUpdate->rowCount() . "\n", FILE_APPEND);
            
            if ($stmtUpdate->rowCount() === 0) {
                file_put_contents($logFile, "WARNING: No rows updated!\n", FILE_APPEND);
            }
            
            $newSummary = $this->_getCartSummary($userId);

            file_put_contents($logFile, "SUCCESS: Cart updated\n", FILE_APPEND);

            return [
                'success' => true,
                'message' => 'Kuantitas diupdate.',
                'data' => [
                    'new_quantity' => $newQuantity,
                    'new_subtotal' => $newQuantity * $product['price'],
                    'new_summary' => $newSummary
                ]
            ];

        } catch (PDOException $e) {
            file_put_contents($logFile, "ERROR: " . $e->getMessage() . "\n", FILE_APPEND);
            return ['success' => false, 'message' => 'Gagal mengupdate kuantitas.'];
        }
    }

    /**
     * Menghapus item tertentu dari keranjang.
     *
     * @param int $userId ID Buyer.
     * @param int $cartItemId ID item keranjang (PK).
     * @return array Status ['success': bool, 'message': string, 'data': array]
     */
    public function removeItem($userId, $cartItemId) {
        try {
            $sql = "DELETE FROM cart_item WHERE cart_item_id = :cart_item_id AND buyer_id = :user_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':cart_item_id' => $cartItemId,
                ':user_id' => $userId
            ]);

            if ($stmt->rowCount() > 0) {
                $newSummary = $this->_getCartSummary($userId);
                return [
                    'success' => true,
                    'message' => 'Item dihapus dari keranjang.',
                    'data' => [
                        'removed_item_id' => $cartItemId,
                        'new_summary' => $newSummary
                    ]
                ];
            } else {
                return ['success' => false, 'message' => 'Item tidak ditemukan untuk dihapus.'];
            }

        } catch (PDOException $e) {
            error_log('Failed to remove cart item: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Gagal menghapus item.'];
        }
    }


    /**
     * Helper pribadi untuk menghitung ulang ringkasan keranjang.
     * Hanya menghitung produk yang tersedia.
     */
    private function _getCartSummary($userId) {
        $cartItems = $this->getCartItemsByUserId($userId);
        $totalItem = 0;
        $totalPrice = 0;

        foreach ($cartItems as $item) {
            $isAvailable = $item['product_id'] && !$item['product_deleted_at'] && $item['product_stock'] > 0;
            if ($isAvailable) {
                $totalItem += $item['quantity'];
                $totalPrice += $item['quantity'] * $item['product_price'];
            }
        }

        return [
            'total_item' => $totalItem,
            'total_price' => $totalPrice,
            'total_price_formatted' => 'Rp ' . number_format($totalPrice),
        ];
    }
    
}
?>