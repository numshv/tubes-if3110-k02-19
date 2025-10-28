<?php

require_once __DIR__ . '/../config.php';

class Product {
  private $db;

  public function __construct() {
    $this->db = getDatabase();
  }

  public function getAllProducts($limit = 0, $offset = 0) {
    try {
      $sql = "SELECT * FROM product";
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

  public function getProductById($id) {
    try {
      if (!is_numeric($id) || $id <= 0) {
        return null;
      }

      $sql = "SELECT * FROM product WHERE product_id = :id";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':id' => $id]);
      $result = $stmt->fetch(PDO::FETCH_ASSOC);
      return $result ?: null;
    } catch (PDOException $e) {
      error_log('Error fetching product by ID: ' . $e->getMessage());
      return null;
    }
  }

  public function getProductByName($name, $limit = 0, $offset = 0) {
    $sql = "SELECT * FROM product WHERE product_name = :name";
    $params = [
      ':name' => $name
    ];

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
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    return $result ?: [];
  }

  public function getProductsByCategories($categories, $limit = 10, $offset = 0) {
    try {
      if (empty($categories) || !is_array($categories) || count($categories) < 1) {
        return [];
      }

      $placeholders = str_repeat('?,', count($categories) - 1) . '?';
      $sql = "SELECT DISTINCT p.* FROM product p 
              JOIN product_category pc ON p.product_id = pc.product_id 
              WHERE pc.category_id IN ($placeholders)";
      
      $params = $categories;

      if ($limit > 0) {
        $sql .= " LIMIT ?";
        $params[] = $limit;
        
        if ($offset > 0) {
          $sql .= " OFFSET ?";
          $params[] = $offset;
        }
      }

      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);
      
      return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log('Error fetching products by category: ' . $e->getMessage());
      return [];
    }
  }

  public function getProductsByPriceRange($minPrice, $maxPrice, $limit = 10, $offset = 0) {
    try {
      if (!is_numeric($minPrice) || !is_numeric($maxPrice) || $minPrice < 0 || $maxPrice < 0 || $minPrice > $maxPrice) {
        return [];
      }

      $limit = max(1, min(100, (int)$limit));
      
      $sql = "SELECT * FROM product WHERE price BETWEEN :min_price AND :max_price LIMIT :limit";
      $stmt = $this->db->prepare($sql);
      $stmt->bindValue(':min_price', (float)$minPrice, PDO::PARAM_STR);
      $stmt->bindValue(':max_price', (float)$maxPrice, PDO::PARAM_STR);
      $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
      $stmt->execute();

      return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log('Error fetching products by price range: ' . $e->getMessage());
      return [];
    }
  }

  public function getProductByKeyword($keyword, $limit = 10, $offset = 0) {
    try {
      if (empty($keyword)) {
        return [];
      }

      $limit = max(0, min(100, (int)$limit));
      
      $sql = "SELECT * FROM product WHERE product_name ILIKE :keyword";

      $params = [
        ':keyword' => '%' . $keyword . '%',
      ];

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

      return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log('Error searching products by keyword: ' . $e->getMessage());
      return [];
    }
  }

  public function getFillteredProducts($filters, $limit = 10, $offset = 0) {
    $sql = "SELECT * FROM product WHERE 1=1";
    $params = [];

    if (isset($filters['categories']) && is_array($filters['categories']) && count($filters['categories']) > 0) {
        $placeholders = [];
        foreach ($filters['categories'] as $index => $categoryId) {
            $key = ':category_' . $index;
            $placeholders[] = $key;
            $params[$key] = (int)$categoryId;
        }
        $sql .= " AND product_id IN (SELECT product_id FROM product_category WHERE category_id IN (" . implode(',', $placeholders) . "))";
    }

      if (isset($filters['min_price']) && isset($filters['max_price']) && 
          is_numeric($filters['min_price']) && is_numeric($filters['max_price'])) {
        $sql .= " AND price BETWEEN :min_price AND :max_price";
        $params[':min_price'] = (float)$filters['min_price'];
        $params[':max_price'] = (float)$filters['max_price'];
      }

      if (isset($filters['keyword']) && !empty($filters['keyword'])) {
        $sql .= " AND name ILIKE :keyword";
        $params[':keyword'] = '%' . $filters['keyword'] . '%';
      }

    if ($limit > 0) {
      $sql .= " LIMIT :limit";
      $params[':limit'] = $limit;
    }

    $stmt = $this->db->prepare($sql);
    $stmt->execute($params);
    $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
    return $result ?: [];
  }

  public function getCategories() {
    try {
      $sql = "SELECT * FROM category ORDER BY name ASC";
      $stmt = $this->db->prepare($sql);
      $stmt->execute();
      return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log('Error fetching categories: ' . $e->getMessage());
      return [];
    }
  }

  public function getTotalProductCount($filters = []) {
    try {
      $sql = "SELECT COUNT(*) as total FROM product WHERE 1=1";
      $params = [];

      if (isset($filters['categories']) && is_array($filters['categories']) && count($filters['categories']) > 0) {
        $placeholders = [];
        foreach ($filters['categories'] as $index => $categoryId) {
            $key = ':category_' . $index;
            $placeholders[] = $key;
            $params[$key] = (int)$categoryId;
        }
        $sql .= " AND product_id IN (SELECT product_id FROM product_category WHERE category_id IN (" . implode(',', $placeholders) . "))";
      }

      if (isset($filters['min_price']) && isset($filters['max_price']) && is_numeric($filters['min_price']) && is_numeric($filters['max_price'])) {
        $sql .= " AND price BETWEEN :min_price AND :max_price";
        $params[':min_price'] = (float)$filters['min_price'];
        $params[':max_price'] = (float)$filters['max_price'];
      }

      if (isset($filters['keyword']) && !empty($filters['keyword'])) {
        $sql .= " AND name ILIKE :keyword";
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
}