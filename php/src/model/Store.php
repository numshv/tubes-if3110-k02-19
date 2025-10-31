<?php

require_once __DIR__ . '/../config.php';

class Store {
  private $db;

  public function __construct() {
    $this->db = getDatabase();
  }

  public function createStore($storeData, $userId) {
    try {
      $sql = "INSERT INTO store (user_id, store_name, store_description, store_logo_path, created_at, updated_at)
              VALUES (:user_id, :store_name, :store_description, :store_logo_path, NOW(), NOW())
              RETURNING store_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([
          ':user_id' => $userId,
          ':store_name' => $storeData['store_name'],
          ':store_description' => $storeData['store_description'],
          ':store_logo_path' => $storeData['store_logo_path']
      ]);

      $result = $stmt->fetch();
      return $result['store_id'];
    } catch (PDOException $e) {
      error_log('Store creation failed: ' . $e->getMessage());
      throw new Exception('Failed to create store');
    }
  }

  public function findById($storeId) {
    try {
      $sql = "SELECT * FROM store WHERE store_id = :store_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':store_id' => $storeId]);

      return $stmt->fetch() ?: null;
    } catch (PDOException $e) {
      error_log('Pencarian toko dengan ID gagal: ' . $e->getMessage());
      return null;
    }
  }

  public function findByName($storeName) {
    try {
      $sql = "SELECT * FROM store WHERE store_name = :store_name";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':store_name' => $storeName]);

      return $stmt->fetch() ?: null;
    } catch (PDOException $e) {
      error_log('Pencarian toko dengan nama gagal: ' . $e->getMessage());
      return null;
    }
  }

  public function storeNameExists($storeName) {
    try {
      $sql = "SELECT COUNT(*) FROM store WHERE store_name = :store_name";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':store_name' => $storeName]);

      $count = $stmt->fetchColumn();
      return $count > 0;
    } catch (PDOException $e) {
      error_log('Pengecekan keberadaan nama toko gagal: ' . $e->getMessage());
      return false;
    }
  }

  public function validateRegistrationStore($storeData) {
    $errors = [];
      
    if (empty($storeData['store_name'])) {
      $errors['store_name'] = 'Nama toko tidak boleh kosong';
    } elseif (strlen($storeData['store_name']) < 2 || strlen($storeData['store_name']) > 100) {
      $errors['store_name'] = 'Nama toko harus antara 2 hingga 100 karakter';
    } elseif ($this->storeNameExists($storeData['store_name'])) {
      $errors['store_name'] = 'Nama toko sudah terdaftar';
    }
    
    if (empty($storeData['store_description']) || trim(strip_tags($storeData['store_description'])) === '') {
      $errors['store_description'] = 'Deskripsi toko tidak boleh kosong';
    } 
    
    if (empty($storeData['store_logo']) || $storeData['store_logo']['error'] === UPLOAD_ERR_NO_FILE) {
      $errors['store_logo'] = 'Logo toko tidak boleh kosong';
    } elseif ($storeData['store_logo']['error'] !== UPLOAD_ERR_OK) {
      $errors['store_logo'] = 'Error upload logo toko';
    } else {
      $logoErrors = $this->validateUploadedFile($storeData['store_logo']);
      if (!empty($logoErrors)) {
          $errors['store_logo'] = $logoErrors;
      }
    }
    
    return $errors;
  }

  private function validateUploadedFile($file) {
    $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    $maxSize = MAX_FILE_SIZE; 
    
    if ($file['size'] > $maxSize) {
      return 'Ukuran file tidak valid';
    }
    
    if (!in_array($file['type'], $allowedTypes)) {
      return 'Format file hanya JPEG, PNG, GIF, atau WebP';
    }
    
    $imageInfo = getimagesize($file['tmp_name']);
    if (!$imageInfo) {
      return 'Ukuran file tidak valid';
    }
    
    return null;
  }

  public function findByUserId($userId) {
      try {
          $sql = "SELECT * FROM store WHERE user_id = :user_id";
          $stmt = $this->db->prepare($sql);
          $stmt->execute([':user_id' => $userId]);
          return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
      } catch (PDOException $e) {
          error_log('Pencarian toko dengan user_id gagal: ' . $e->getMessage());
          return null;
      }
  }
  public function getQuickStats($storeId) {
      try {
          $stats = [];

          // Total Produk Unik
          $sqlProducts = "SELECT COUNT(product_id) AS count 
                          FROM product 
                          WHERE store_id = :store_id AND deleted_at IS NULL";
          $stmtProducts = $this->db->prepare($sqlProducts);
          $stmtProducts->execute([':store_id' => $storeId]);
          $stats['total_products'] = (int)$stmtProducts->fetchColumn() ?: 0;

          // Pending Orders
          $sqlOrders = "SELECT COUNT(order_id) AS count 
                        FROM orders 
                        WHERE store_id = :store_id AND status = 'waiting_approval'";
          $stmtOrders = $this->db->prepare($sqlOrders);
          $stmtOrders->execute([':store_id' => $storeId]);
          $stats['pending_orders'] = (int)$stmtOrders->fetchColumn() ?: 0;

          // Produk Stok Menipis (< 10)
          $sqlStock = "SELECT COUNT(product_id) AS count 
                      FROM product 
                      WHERE store_id = :store_id AND stock < 10 AND deleted_at IS NULL";
          $stmtStock = $this->db->prepare($sqlStock);
          $stmtStock->execute([':store_id' => $storeId]);
          $stats['low_stock_products'] = (int)$stmtStock->fetchColumn() ?: 0;
          
          // Total Pendapatan
          $sqlBalance = "SELECT balance FROM store WHERE store_id = :store_id";
          $stmtBalance = $this->db->prepare($sqlBalance);
          $stmtBalance->execute([':store_id' => $storeId]);
          $stats['total_revenue'] = (int)$stmtBalance->fetchColumn() ?: 0;


          return $stats;
      } catch (PDOException $e) {
          error_log('Gagal mengambil quick stats: ' . $e->getMessage());
          return [
              'total_products' => 0,
              'pending_orders' => 0,
              'low_stock_products' => 0,
              'total_revenue' => 0
          ];
      }
  }
  public function getPerformanceData($storeId) {
      try {
          $sql = "SELECT 
                      o.order_id, 
                      o.created_at, 
                      o.received_at, 
                      u.name AS buyer_name, 
                      oi.quantity, 
                      oi.price_at_order, 
                      oi.subtotal,
                      p.product_name
                  FROM orders o
                  JOIN order_items oi ON o.order_id = oi.order_id
                  JOIN product p ON oi.product_id = p.product_id
                  JOIN users u ON o.buyer_id = u.user_id
                  WHERE o.store_id = :store_id AND o.status = 'received'
                  ORDER BY o.received_at DESC";
          
          $stmt = $this->db->prepare($sql);
          $stmt->execute([':store_id' => $storeId]);
          return $stmt->fetchAll(PDO::FETCH_ASSOC);

      } catch (PDOException $e) {
          error_log('Gagal mengambil data performa: ' . $e->getMessage());
          return [];
      }
  }

  public function updateStore($storeId, $data) {
      try {
          $sql = "UPDATE store 
                  SET store_name = :store_name, 
                      store_description = :store_description,
                      updated_at = NOW()";
          
          $params = [
              ':store_id' => $storeId,
              ':store_name' => $data['store_name'],
              ':store_description' => $data['store_description']
          ];
          
          if (isset($data['store_logo_path'])) {
              $sql .= ", store_logo_path = :store_logo_path";
              $params[':store_logo_path'] = $data['store_logo_path'];
          }
          
          $sql .= " WHERE store_id = :store_id";
          
          $stmt = $this->db->prepare($sql);
          return $stmt->execute($params);

      } catch (PDOException $e) {
          error_log('Update toko gagal: ' . $e->getMessage());
          return false;
      }
  }
}