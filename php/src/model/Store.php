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
}