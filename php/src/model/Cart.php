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

    public function getCartItemsByUserId($userId){
        try{
            $sql = "SELECT cart_item_id, product_id, quantity  FROM cart_item 
                    WHERE buyer_id = :user_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':user_id' => $userId]);
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);

        }catch (PDOException $e) {
            error_log('Failed to fetch item quantity from cart: ' . $e->getMessage());
            return [];
        }

    }

}
?>