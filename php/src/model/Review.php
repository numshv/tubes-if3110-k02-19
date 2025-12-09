<?php
require_once __DIR__ . '/../config.php';

class Review {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
    }

    public function create($data) {
        try {
            $sql = "INSERT INTO reviews (user_id, product_id, order_id, rating, review_text, images, created_at)
                    VALUES (:user_id, :product_id, :order_id, :rating, :review_text, :images, NOW())
                    RETURNING review_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':user_id' => $data['user_id'],
                ':product_id' => $data['product_id'],
                ':order_id' => $data['order_id'],
                ':rating' => $data['rating'],
                ':review_text' => $data['review_text'],
                ':images' => $data['images']
            ]);
            
            return $stmt->fetch()['review_id'];
        } catch (PDOException $e) {
            error_log("Create review error: " . $e->getMessage());
            return false;
        }
    }

    public function getByProductId($productId, $limit = 5, $offset = 0) {
        try {
            $sql = "SELECT r.*, u.name as user_name 
                    FROM reviews r
                    JOIN users u ON r.user_id = u.user_id
                    WHERE r.product_id = :product_id AND r.is_hidden = FALSE
                    ORDER BY r.created_at DESC
                    LIMIT :limit OFFSET :offset";
            
            $stmt = $this->db->prepare($sql);
            $stmt->bindValue(':product_id', $productId, PDO::PARAM_INT);
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            
            return $stmt->fetchAll();
        } catch (PDOException $e) {
            return [];
        }
    }

    public function getStats($productId) {
        try {
            $sql = "SELECT 
                        COUNT(*) as total_reviews, 
                        COALESCE(AVG(rating), 0) as average_rating,
                        COUNT(CASE WHEN rating = 5 THEN 1 END) as star_5,
                        COUNT(CASE WHEN rating = 4 THEN 1 END) as star_4,
                        COUNT(CASE WHEN rating = 3 THEN 1 END) as star_3,
                        COUNT(CASE WHEN rating = 2 THEN 1 END) as star_2,
                        COUNT(CASE WHEN rating = 1 THEN 1 END) as star_1
                    FROM reviews 
                    WHERE product_id = :product_id AND is_hidden = FALSE";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':product_id' => $productId]);
            return $stmt->fetch();
        } catch (PDOException $e) {
            return null;
        }
    }

    public function canUserReview($userId, $productId, $orderId) {
        try {
            $sqlOrder = "SELECT status FROM orders WHERE order_id = :order_id AND buyer_id = :user_id";
            $stmt = $this->db->prepare($sqlOrder);
            $stmt->execute([':order_id' => $orderId, ':user_id' => $userId]);
            $order = $stmt->fetch();

            if (!$order || $order['status'] !== 'received') {
                return ['allowed' => false, 'message' => 'Pesanan belum diterima atau tidak valid.'];
            }

            $sqlItem = "SELECT COUNT(*) FROM order_items WHERE order_id = :order_id AND product_id = :product_id";
            $stmt = $this->db->prepare($sqlItem);
            $stmt->execute([':order_id' => $orderId, ':product_id' => $productId]);
            if ($stmt->fetchColumn() == 0) {
                return ['allowed' => false, 'message' => 'Produk tidak ada dalam pesanan ini.'];
            }

            $sqlReview = "SELECT COUNT(*) FROM reviews WHERE order_id = :order_id AND product_id = :product_id";
            $stmt = $this->db->prepare($sqlReview);
            $stmt->execute([':order_id' => $orderId, ':product_id' => $productId]);
            if ($stmt->fetchColumn() > 0) {
                return ['allowed' => false, 'message' => 'Anda sudah mengulas produk ini.'];
            }

            return ['allowed' => true];
        } catch (PDOException $e) {
            error_log($e->getMessage());
            return ['allowed' => false, 'message' => 'Terjadi kesalahan server.'];
        }
    }
}