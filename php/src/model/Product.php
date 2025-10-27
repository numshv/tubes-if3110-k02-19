<?php

require_once __DIR__ . '/../config.php';

class Product {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
    }

    public function getAllProducts() {
        try {
            $sql = "SELECT product_id, product_name 
                    FROM product 
                    WHERE deleted_at IS NULL 
                    ORDER BY product_name ASC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute();
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);

        } catch (PDOException $e) {
            error_log('Failed to fetch products: ' . $e->getMessage());
            throw new Exception('Failed to fetch products');
        }
    }

    public function getProductById($productId) {
        try {
            $sql = "SELECT * FROM product WHERE product_id = :id AND deleted_at IS NULL";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $productId]);
            
            return $stmt->fetch(PDO::FETCH_ASSOC) ?: null; 

        } catch (PDOException $e) {
            error_log('Failed to fetch product by ID: ' . $e->getMessage());
            throw new Exception('Failed to fetch product');
        }
    }
}
?>