<?php
require_once __DIR__ . '/../config.php';

class Product {
  private $db;

  public function __construct() {
    $this->db = getDatabase();
  }

  public function getAllProducts($limit = 0, $offset = 0) {
    try {
      $sql = "SELECT * FROM product WHERE deleted_at IS NULL ORDER BY product_name ASC";
      $params = [];

      if ($limit > 0) {
        $sql .= " LIMIT :limit";
        $params[':limit'] = $limit;
        
        if ($offset > 0) {
          $sql .= " OFFSET :offset";
          $params[':offset'] = $offset;
        }
      }
      
      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);

      $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
      return $result ?: [];
    } catch (PDOException $e) {
      error_log('Error fetching products: ' . $e->getMessage());
      return [];
    }
  }

  public function getAllProductsDetails($limit = 0, $offset = 0) {
    try {
      $sql = "SELECT p.*,
                     s.store_name,
                     s.store_description,
                     s.store_logo_path
              FROM product p
              INNER JOIN store s ON p.store_id = s.store_id
              WHERE p.deleted_at IS NULL
              ORDER BY p.product_name ASC";
      $params = [];

      if ($limit > 0) {
        $sql .= " LIMIT :limit";
        $params[':limit'] = $limit;

        if ($offset > 0) {
          $sql .= " OFFSET :offset";
          $params[':offset'] = $offset;
        }
      }

      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);

      $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
      return $result ?: [];
    } catch (PDOException $e) {
      error_log('Error fetching product details: ' . $e->getMessage());
      return [];
    }
  }

  public function getProductById($id) {
    try {
      if (!is_numeric($id) || $id <= 0) {
        return null;
      }

      $sql = "SELECT * FROM product WHERE product_id = :id AND deleted_at IS NULL";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':id' => $id]);
      $result = $stmt->fetch(PDO::FETCH_ASSOC);
      return $result ?: null;
    } catch (PDOException $e) {
      error_log('Error fetching product by ID: ' . $e->getMessage());
      return null;
    }
  }

  public function getFilteredProducts($filters, $limit = 10, $offset = 0) {
    $sql = "SELECT p.*, s.store_name, s.store_description, s.store_logo_path
            FROM product p
            INNER JOIN store s ON p.store_id = s.store_id
            WHERE p.deleted_at IS NULL AND 1=1";
    $params = [];

    if (isset($filters['store_id']) && is_numeric($filters['store_id'])) {
        $sql .= " AND p.store_id = :store_id";
        $params[':store_id'] = (int)$filters['store_id'];
    }

    if (isset($filters['categories']) && is_array($filters['categories']) && count($filters['categories']) > 0) {
        $placeholders = [];
        foreach ($filters['categories'] as $index => $categoryId) {
            $key = ':category_' . $index;
            $placeholders[] = $key;
            $params[$key] = (int)$categoryId;
        }
        $sql .= " AND p.product_id IN (SELECT product_id FROM category_item WHERE category_id IN (" . implode(',', $placeholders) . "))";
    }

    if ((isset($filters['min_price']) && is_numeric($filters['min_price'])) || 
        (isset($filters['max_price']) && is_numeric($filters['max_price']))) {
      $sql .= " AND price BETWEEN :min_price AND :max_price";
      $params[':min_price'] = isset($filters['min_price']) ? (float)$filters['min_price'] : 0;
      $params[':max_price'] = isset($filters['max_price']) ? (float)$filters['max_price'] : 99999999;
    }

    if (isset($filters['keyword']) && !empty($filters['keyword'])) {
      $sql .= " AND product_name ILIKE :keyword";
      $params[':keyword'] = '%' . $filters['keyword'] . '%';
    }

    if ($limit > 0) {
      $sql .= " LIMIT :limit";
      $params[':limit'] = $limit;
      
      if ($offset > 0) {
        $sql .= " OFFSET :offset";
        $params[':offset'] = $offset;
      }
    }

    $stmt = $this->db->prepare($sql);
    $stmt->execute($params);
    $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
    return $result ?: [];
  }

  public function getCategories($storeId = null) {
    try {
      $sql = "SELECT c.category_id, c.name FROM category c";
      $params = [];

      if ($storeId !== null && is_numeric($storeId)) {
          $sql .= " JOIN category_item ci ON c.category_id = ci.category_id
                    JOIN product p ON ci.product_id = p.product_id
                    WHERE p.store_id = :store_id
                    GROUP BY c.category_id, c.name";
          $params[':store_id'] = (int)$storeId;
      }

      $sql .= " ORDER BY c.name ASC";
      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);
      return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log('Error fetching categories: ' . $e->getMessage());
      return [];
    }
  }

  public function getTotalProductCount($filters = []) {
    try {
      $sql = "SELECT COUNT(*) as total FROM product WHERE deleted_at IS NULL AND 1=1";
      $params = [];

      if (isset($filters['store_id']) && is_numeric($filters['store_id'])) {
          $sql .= " AND store_id = :store_id";
          $params[':store_id'] = (int)$filters['store_id'];
      }

      if (isset($filters['categories']) && is_array($filters['categories']) && count($filters['categories']) > 0) {
        $placeholders = [];
        foreach ($filters['categories'] as $index => $categoryId) {
            $key = ':category_' . $index;
            $placeholders[] = $key;
            $params[$key] = (int)$categoryId;
        }
        $sql .= " AND product_id IN (SELECT product_id FROM category_item WHERE category_id IN (" . implode(',', $placeholders) . "))";
      }

      if ((isset($filters['min_price']) && is_numeric($filters['min_price'])) || 
          (isset($filters['max_price']) && is_numeric($filters['max_price']))) {
        $sql .= " AND price BETWEEN :min_price AND :max_price";
        $params[':min_price'] = isset($filters['min_price']) ? (float)$filters['min_price'] : 0;
        $params[':max_price'] = isset($filters['max_price']) ? (float)$filters['max_price'] : 99999999;
      }

      if (isset($filters['keyword']) && !empty($filters['keyword'])) {
        $sql .= " AND product_name ILIKE :keyword";
        $params[':keyword'] = '%' . $filters['keyword'] . '%';
      }

      $stmt = $this->db->prepare($sql);
      foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
      }
      $stmt->execute();
      $result = $stmt->fetch(PDO::FETCH_ASSOC);
      return (int)$result['total'];
    } catch (PDOException $e) {
      error_log('Error counting products: ' . $e->getMessage());
      return 0;
    }
  }

  /**
     * Mengambil detail produk LENGKAP termasuk info toko terkait.
     * Menggunakan JOIN untuk menggabungkan tabel product dan store.
     */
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

    public function reduceStock($productId, $quantity) {
        $sql = "UPDATE product SET stock = stock - :quantity
                WHERE product_id = :product_id AND stock >= :quantity";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':quantity' => $quantity,
            ':product_id' => $productId
        ]);

        return $stmt->rowCount() > 0;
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

    // keperluan auction as a helper
  public function deductStock($productId, $quantity) {
    $sql = "UPDATE product SET stock = stock - :quantity, updated_at = NOW() 
            WHERE product_id = :product_id AND stock >= :quantity";
            
    $stmt = $this->db->prepare($sql);
    $stmt->execute([
        ':quantity' => $quantity,
        ':product_id' => $productId
    ]);
    
    if ($stmt->rowCount() === 0) {
        throw new Exception("Gagal mengurangi stok produk untuk lelang. Stok tidak mencukupi.");
    }

  }

  public function restoreStock($productId, $quantity) {
    try {
        $sql = "UPDATE product SET stock = stock + :quantity, updated_at = NOW() 
                WHERE product_id = :product_id";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            ':quantity' => $quantity,
            ':product_id' => $productId
        ]);
    } catch (PDOException $e) {
        error_log('Failed to restore stock: ' . $e->getMessage());
        throw new Exception('Gagal mengembalikan stok produk.');
    }
  }
}
?>
