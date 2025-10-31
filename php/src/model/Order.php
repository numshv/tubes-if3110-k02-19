<?php
require_once __DIR__ . '/../config.php';

class Order {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
    }

    public function createOrder($buyerId, $storeId, $totalPrice, $shippingAddress) {
        $sql = "INSERT INTO orders (buyer_id, store_id, total_price, shipping_address, status, created_at)
                VALUES (:buyer_id, :store_id, :total_price, :shipping_address, 'waiting_approval', NOW())
                RETURNING order_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':buyer_id' => $buyerId,
            ':store_id' => $storeId,
            ':total_price' => $totalPrice,
            ':shipping_address' => $shippingAddress
        ]);
        
        $result = $stmt->fetch();
        return $result ? $result['order_id'] : false;
    }

    public function createOrderItem($orderId, $productId, $quantity, $priceAtOrder) {
        $sql = "INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
                VALUES (:order_id, :product_id, :quantity, :price_at_order, :subtotal)";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            ':order_id' => $orderId,
            ':product_id' => $productId,
            ':quantity' => $quantity,
            ':price_at_order' => $priceAtOrder,
            ':subtotal' => $quantity * $priceAtOrder
        ]);
    }
}
?>