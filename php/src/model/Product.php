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

    public function createProduct($productData) {
        try {
            $sql = "INSERT INTO product 
                    (store_id, product_name, description, price, stock, main_image_path, created_at, updated_at) 
                    VALUES 
                    (:store_id, :product_name, :description, :price, :stock, :main_image_path, NOW(), NOW())
                    RETURNING product_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':store_id' => $productData['store_id'],
                ':product_name' => $productData['product_name'],
                ':description' => $productData['description'],
                ':price' => $productData['price'],
                ':stock' => $productData['stock'],
                ':main_image_path' => $productData['main_image_path']
            ]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return $result ? $result['product_id'] : null;

        } catch (PDOException $e) {
            error_log('Failed to create product: ' . $e->getMessage());
            throw new Exception('Failed to create product');
        }
    }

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

    public function getProductsByStoreId($storeId) {
        try {
            $sql = "SELECT 
                        p.product_id,
                        p.product_name,
                        p.description,
                        p.price,
                        p.stock,
                        p.main_image_path,
                        p.created_at,
                        JSON_AGG(
                            JSON_BUILD_OBJECT(
                                'category_id', c.category_id,
                                'name', c.name
                            )
                        ) FILTER (WHERE c.category_id IS NOT NULL) AS categories
                    FROM product p
                    LEFT JOIN category_item ci ON p.product_id = ci.product_id
                    LEFT JOIN category c ON ci.category_id = c.category_id
                    WHERE p.store_id = :store_id AND p.deleted_at IS NULL
                    GROUP BY p.product_id
                    ORDER BY p.created_at DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':store_id' => $storeId]);
            
            $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($products as &$product) {
                if ($product['categories']) {
                    $product['categories'] = json_decode($product['categories'], true);
                } else {
                    $product['categories'] = [];
                }
            }
            
            return $products;

        } catch (PDOException $e) {
            error_log('Failed to fetch products by store: ' . $e->getMessage());
            throw new Exception('Failed to fetch products');
        }
    }

    public function softDeleteProduct($productId) {
        try {
            $sql = "UPDATE product 
                    SET deleted_at = NOW() 
                    WHERE product_id = :product_id AND deleted_at IS NULL";
            
            $stmt = $this->db->prepare($sql);
            return $stmt->execute([':product_id' => $productId]);

        } catch (PDOException $e) {
            error_log('Failed to soft delete product: ' . $e->getMessage());
            throw new Exception('Failed to delete product');
        }
    }

    public function updateProduct($productId, $updateData) {
        try {
            $sql = "UPDATE product SET ";
            $fields = [];
            $params = [];

            foreach ($updateData as $key => $value) {
                $fields[] = "$key = ?";
                $params[] = $value;
            }

            $sql .= implode(", ", $fields);
            $sql .= ", updated_at = NOW() WHERE product_id = ?";
            $params[] = $productId;

            $stmt = $this->db->prepare($sql);
            return $stmt->execute($params);

        } catch (PDOException $e) {
            error_log('Failed to update product: ' . $e->getMessage());
            throw new Exception('Failed to update product');
        }
    }
}
?>