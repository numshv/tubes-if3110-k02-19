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

    /**
     * Mengambil detail produk LENGKAP termasuk info toko terkait.
     * Menggunakan JOIN untuk menggabungkan tabel product dan store.
     */
    public function getProductDetailById($productId) {
            try {
                $sql = "SELECT p.*,
                            s.store_name,
                            s.store_description,
                            s.store_logo_path,
                            s.store_id,
                            STRING_AGG(c.name, ', ') AS category_names 
                        FROM product p
                        INNER JOIN store s ON p.store_id = s.store_id
                        LEFT JOIN category_item ci ON p.product_id = ci.product_id 
                        LEFT JOIN category c ON ci.category_id = c.category_id
                        WHERE p.product_id = :id AND p.deleted_at IS NULL
                        GROUP BY p.product_id, s.store_id 
                        ";

                $stmt = $this->db->prepare($sql);
                $stmt->execute([':id' => $productId]);

                $productData = $stmt->fetch(PDO::FETCH_ASSOC);

                if ($productData && !empty($productData['category_names'])) {
                    $productData['categories'] = explode(', ', $productData['category_names']);
                } else if ($productData) {
                    $productData['categories'] = []; 
                }

                return $productData ?: null;

            } catch (PDOException $e) {
                error_log('Failed to fetch product detail by ID: ' . $e->getMessage());
                throw new Exception('Failed to fetch product detail');
            }
    }
}
?>