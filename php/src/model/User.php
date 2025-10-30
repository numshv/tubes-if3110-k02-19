<?php

require_once __DIR__ . '/../config.php';

class User {
  private $db;
  
  public function __construct() {
    $this->db = getDatabase();
  }
  
  public function createUser($userData) {
    try {
      // hash
      $hashedPassword = password_hash($userData['password'], PASSWORD_DEFAULT);

      $sql = "INSERT INTO users (email, password, role, name, address, created_at, updated_at)
              VALUES (:email, :password, :role, :name, :address, NOW(), NOW())
              RETURNING user_id";
      
      $stmt = $this->db->prepare($sql);
      $stmt->execute([
          ':email' => $userData['email'],
          ':password' => $hashedPassword,
          ':role' => $userData['role'],
          ':name' => $userData['name'],
          ':address' => $userData['address'] ?? ''
      ]);
      
      $result = $stmt->fetch();
      return $result['user_id'];
        
    } catch (PDOException $e) {
      error_log('User creation failed: ' . $e->getMessage());
      throw new Exception('Failed to create user');
    }
  }

  public function findById($userId) {
    try {
      $sql = "SELECT * FROM users WHERE user_id = :user_id";
      
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':user_id' => $userId]);
      
      return $stmt->fetch() ?: null;
    } catch (PDOException $e) {
      error_log('Pencarian user dengan ID gagal: ' . $e->getMessage());
      return null;
    }
  }

  public function findByEmail($email) {
    try {
      $sql = "SELECT * FROM users WHERE email = :email";
      
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':email' => $email]);
      
      return $stmt->fetch() ?: null;
        
    } catch (PDOException $e) {
      error_log('Pencarian user dengan email gagal: ' . $e->getMessage());
      return null;
    }
  }
  
  public function authenticate($email, $password) {
    try {
      $user = $this->findByEmail($email);
      
      if ($user && password_verify($password, $user['password'])) {
        unset($user['password']);
        return $user;
      }
      
      return false;
    } catch (Exception $e) {
      error_log('User authentication failed: ' . $e->getMessage());
      return false;
    }
  }
  
  public function emailExists($email) {
    try {
      $sql = "SELECT COUNT(*) as count FROM users WHERE email = :email";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':email' => $email]);
      
      $result = $stmt->fetch();
      return $result['count'] > 0;
        
    } catch (PDOException $e) {
      error_log(message: 'Email existence check failed: ' . $e->getMessage());
      return false;
    }
  }

  public function addBalance($userId, $amount): mixed {
    try {
      $sql = "UPDATE users SET balance = balance + :amount, updated_at = NOW() WHERE user_id = :user_id";
      $stmt = $this->db->prepare($sql);
      return $stmt->execute([
          ':user_id' => $userId,
          ':amount' => $amount
      ]);
    } catch (PDOException $e) {
      error_log('Penambahan balance gagal: ' . $e->getMessage());
      return false;
    }
  }
  
  public function subtractBalance($userId, $amount) {
    try {            
      $sql = "UPDATE users SET balance = balance - :amount, updated_at = NOW() 
              WHERE user_id = :user_id AND balance - :amount >= 0";
      
      $stmt = $this->db->prepare($sql);
      return $stmt->execute([
          ':user_id' => $userId,
          ':amount' => $amount
      ]);
    } catch (PDOException $e) {
      error_log('Pengurangan balance gagal: ' . $e->getMessage());
      return false;
    }
  }
  
  public function validateRegistrationUser($userData, $confirmPassword = null) {
    $errors = [];
    
    // nama
    if (empty($userData['name'])) {
      $errors['name'] = 'Name tidak boleh kosong';
    } elseif (strlen($userData['name']) < 2 || strlen($userData['name']) > 100) {
      $errors['name'] = 'Nama harus antara 2 hingga 100 karakter';
    }
    
    // email
    if (empty($userData['email'])) {
        $errors['email'] = 'Email tidak boleh kosong';
    } elseif (!filter_var($userData['email'], FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Format email tidak valid';
    } elseif ($this->emailExists($userData['email'])) {
        $errors['email'] = 'Email sudah terdaftar';
    }
    
    // password
    if (empty($userData['password'])) {
        $errors['password'] = 'Password tidak boleh kosong';
    } elseif (strlen($userData['password']) < 8) {
        $errors['password'] = 'Password harus setidaknya 8 karakter';
    } elseif (!preg_match('/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&\-_])[A-Za-z\d@$!%*?&\-_]{8,}$/', $userData['password'])) {
        $errors['password'] = 'Password harus mengandung huruf besar, kecil, angka, dan simbol (@$!%*?&)';
    }
    
    // address validation for both buyer and seller
    if (isset($userData['address'])) {
        if (empty($userData['address'])) {
            $errors['address'] = 'Alamat tidak boleh kosong';
        } elseif (strlen(trim($userData['address'])) < 10) {
            $errors['address'] = 'Alamat harus minimal 10 karakter';
        }
    }
    
    // confirm password
    if ($confirmPassword !== null && $userData['password'] !== $confirmPassword) {
        $errors['confirm_password'] = 'Password tidak cocok';
    }
    
    // role
    if (empty($userData['role']) || !in_array($userData['role'], ['BUYER', 'SELLER'])) {
        $errors['role'] = 'Role user tidak valid';
    }
    
    return $errors;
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

  public function validateTopUpAmount($amount) {
        $errors = [];

        if (empty($amount) && $amount !== 0 && $amount !== '0') { 
             $errors['amount'] = 'Jumlah top-up tidak boleh kosong';
        } elseif (!is_numeric($amount)) {
             $errors['amount'] = 'Jumlah top-up harus berupa angka';
        } elseif ($amount < 1000) {
             $errors['amount'] = 'Jumlah minimum top-up adalah Rp 1.000';
        } elseif ($amount > 100000000000000000) { 
             $errors['amount'] = 'Jumlah maksimum top-up adalah Rp 100.000.000';
        }

        return $errors;
    }

  public function updateProfile($userId, $userData) {
    try {
      $sql = "UPDATE users SET ";
      $params = [];

      if (isset($userData['name']) && !empty($userData['name'])) {
        $sql .= "name = :name, ";
        $params[':name'] = $userData['name'];
      }

      if (isset($userData['address']) && !empty($userData['address'])) {
        $sql .= "address = :address, ";
        $params[':address'] = $userData['address'];
      }

      if (isset($userData['newPassword']) && !empty($userData['newPassword']) && isset($userData['oldPassword']) && !empty($userData['oldPassword'])) {
        if ($this->verifyPassword($userId, $userData['oldPassword'])) {
          $hashedNewPassword = password_hash($userData['newPassword'], PASSWORD_DEFAULT);
          $sql .= "password = :password, ";
          $params[':password'] = $hashedNewPassword;
        } else {
          return false; 
        }
      }

      $sql .= "updated_at = NOW() WHERE user_id = :user_id";
      $params[':user_id'] = $userId;

      $stmt = $this->db->prepare($sql);
      return $stmt->execute($params);

    } catch (PDOException $e) {
      error_log('Update profile failed: ' . $e->getMessage());
      return false;
    }
  }

  private function verifyPassword($userId, $password) {
    try {
      $user = $this->findById($userId);
      
      if ($user && password_verify($password, $user['password'])) {
        return true;
      }
      
      return false;
    } catch (Exception $e) {
      error_log('Password verification failed: ' . $e->getMessage());
      return false;
    }
  }

  public function changePassword($userId, $oldPassword, $newPassword) {
    try {
      $user = $this->findById($userId);
      
      if (!$user || !password_verify($oldPassword, $user['password'])) {
        return false; 
      }
      
      $hashedNewPassword = password_hash($newPassword, PASSWORD_DEFAULT);
      
      $sql = "UPDATE users SET password = :new_password, updated_at = NOW() WHERE user_id = :user_id";
      $stmt = $this->db->prepare($sql);
      return $stmt->execute([
          ':new_password' => $hashedNewPassword,
          ':user_id' => $userId
      ]);
    } catch (PDOException $e) {
      error_log('Change password failed: ' . $e->getMessage());
      return false;
    }
  }

}

?>