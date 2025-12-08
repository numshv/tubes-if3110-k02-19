<?php

require_once __DIR__ . '/../model/User.php';
require_once __DIR__ . '/../model/Store.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php'; 

class AuthController {
  private $userModel;
  private $storeModel;
  private $db;
  
  public function __construct() {
    $this->db = getDatabase();
    $this->userModel = new User();
    $this->storeModel = new Store();
  }
    
  public function registerBuyer() {
    header('Content-Type: application/json');

    if (isLoggedIn()) {
      $this->setToastMessage('Anda sudah login.', 'success');
      echo json_encode(['status' => 'success', 'message' => 'Sudah login', 'redirect' => '/']);
      exit;
    }
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
      echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
      exit;
    }

    try {
      $formData = [
        'name' => trim($_POST['name'] ?? ''),
        'email' => trim($_POST['email'] ?? ''),
        'address' => trim($_POST['address'] ?? ''),
        'password'=> trim($_POST['password'] ??''),
        'role' => 'BUYER'
      ];

      $confirmPassword = $_POST['confirm_password'] ?? '';

      $errors = $this->userModel->validateRegistrationUser($formData, $confirmPassword);
      if (!empty($errors)) {
        echo json_encode(['status' => 'error', 'message' => 'Registrasi gagal', 'errors' => $errors]);
        exit;
      }      $userId = $this->userModel->createUser($formData);
      
      // Auto-create push_preferences with all enabled (TRUE)
      $this->createDefaultPushPreferences($userId);
      
      $this->createUserSession($userId, $formData);
      
      $this->setToastMessage('Registrasi berhasil!', 'success');
      echo json_encode(['status' => 'success', 'message' => 'Registrasi berhasil!', 'redirect' => '/']);
      exit;
    } catch (Exception $e) {
      error_log('Buyer registration error: ' . $e->getMessage());
      echo json_encode(['status' => 'error', 'message' => 'Pendaftaran gagal. Silakan coba lagi.']);
      exit;
    }
  }

  public function registerSeller() {
    header('Content-Type: application/json');
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
      echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
      exit;
    }

    if (isLoggedIn()) {
      $this->setToastMessage('Anda sudah login.', 'success');
      echo json_encode(['status' => 'success', 'message' => 'Sudah login', 'redirect' => '/dashboard']);
      exit;
    }

    try {
      $userData = [
        'name' => trim($_POST['name'] ?? ''),
        'email' => trim($_POST['email'] ?? ''),
        'address' => trim($_POST['address'] ?? ''),
        'password'=> trim($_POST['password'] ??''),
        'role' => 'SELLER'
      ];
      $confirmPassword = $_POST['confirm_password'] ?? '';

      $userErrors = $this->userModel->validateRegistrationUser($userData, $confirmPassword);
      if (!empty($userErrors)) {
        echo json_encode(['status' => 'error', 'message' => 'Registrasi gagal', 'errors' => $userErrors]);
        exit;
      }

      $storeData = [
        'store_name' => trim($_POST['store_name'] ?? ''),
        'store_description' => trim($_POST['store_description'] ?? ''),
        'store_logo' => $_FILES['store_logo'] ?? null,
      ];

      $storeErrors = $this->storeModel->validateRegistrationStore($storeData);

      if (!empty($storeErrors)) {
        echo json_encode(['status' => 'error', 'message' => 'Registrasi gagal', 'errors' => $storeErrors]);
        exit;
      }

      $logoPath = $this->handleLogoUpload($storeData['store_logo']);
      if (!$logoPath) {
        echo json_encode(['status' => 'error', 'message' => 'Gagal mengunggah logo toko.']);
        exit;
      }

      $storeData['store_logo_path'] = $logoPath;

      $this->db->beginTransaction();      try {
        $userId = $this->userModel->createUser($userData);
        
        $this->createDefaultPushPreferences($userId);
        
        $storeId = $this->storeModel->createStore($storeData, $userId);
        $this->db->commit();
        $userData['store_id'] = $storeId;
        $userData['store_name'] = $storeData['store_name'];
        $userData['store_balance'] = 0;
        $userData['store_logo_path'] = $storeData['store_logo_path'];
        $this->createUserSession($userId, $userData, $storeId);
        
        echo json_encode(['status' => 'success', 'message' => 'Pendaftaran toko berhasil!', 'redirect' => '/dashboard']);
        exit;
      } catch (Exception $e) {
        $this->db->rollBack();
        if ($logoPath && file_exists($logoPath)) {
          unlink($logoPath);
        }
        throw $e;
      }
    } catch (Exception $e) {
      error_log($e->getMessage());
      echo json_encode(['status' => 'error', 'message' => 'Pendaftaran gagal. Silakan coba lagi']);
      exit;
    }
  }

  public function login() {
    header('Content-Type: application/json');
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
      echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
      exit;
    }

    if (isLoggedIn()) {
      $this->setToastMessage('Anda sudah login.', 'success');
      echo json_encode(['status' => 'success', 'message' => 'Sudah login', 'redirect' => '/']);
      exit;
    }

    try {
      $email = trim($_POST['email'] ?? '');
      $password = trim($_POST['password'] ?? '');

      if (empty($email) || empty($password)) {
        echo json_encode(['status' => 'error', 'message' => 'Tidak boleh ada masukan kosong']);
        exit;
      }

      $user = $this->userModel->authenticate($email, $password);

      if (!$user) {
        echo json_encode(['status' => 'error', 'message' => 'Email atau password tidak valid']);
        exit;
      }      if ($user['role'] == 'SELLER') {
          $store = $this->storeModel->findByUserId($user['user_id']);
          if ($store) {
              $user['store_id'] = $store['store_id'];
              $user['store_name'] = $store['store_name'];
              $user['store_balance'] = $store['balance'];
              $user['store_logo_path'] = $store['store_logo_path'];
          } else {
              throw new Exception("Akun seller tidak memiliki data toko terkait.");
          }
      }

      $this->ensurePushPreferences($user['user_id']);
      
      $redirectUrl = '';
      if ($user['role'] == 'BUYER') {
        $this->createUserSession($user['user_id'], $user);
        $redirectUrl = '/';
      } elseif ($user['role'] == 'SELLER') {
        $this->createUserSession($user['user_id'], $user, $user['store_id']);
        $redirectUrl = '/dashboard';
      } else {
        throw new Exception("User tidak valid");
      }

      $shouldSubscribe = $this->shouldAutoSubscribePush($user['user_id']);

      if ($user['role'] == 'BUYER') {
        $this->setToastMessage('Login berhasil!', 'success');
      }
      
      echo json_encode([
        'status' => 'success', 
        'message' => 'Login berhasil!', 
        'redirect' => $redirectUrl,
        'shouldSubscribePush' => $shouldSubscribe
      ]);
      exit;
    } catch (Exception $e) {
      error_log('Login error: ' . $e->getMessage());
      echo json_encode(['status' => 'error', 'message' => 'Login gagal. Silakan coba lagi']);
      exit;
    }
  }
  public function logout() {
    if (!isLoggedIn()) {
      $this->setToastMessage('Anda belum login.', 'info');
      header('Location: /');
      exit;
    }

    $userId = $_SESSION['user_id'] ?? null;
    if ($userId) {
      $this->deletePushSubscription($userId);
    }

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
      $params = session_get_cookie_params();
      setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }

    session_destroy();

    session_start();

    $this->setToastMessage('Logout berhasil.', 'success');
    header('Location: /');
    exit;
  }
    
  private function createUserSession($userId, $userData, $storeId = null) {
    session_regenerate_id(true);
    
    $_SESSION['user_id'] = $userId;
    $_SESSION['user_name'] = $userData['name'];
    $_SESSION['user_email'] = $userData['email'];
    $_SESSION['user_role'] = $userData['role'];
    
    if ($storeId && $userData['role'] === 'SELLER') {
      $_SESSION['store_id'] = $userData['store_id'] ?? null;
      $_SESSION['store_name'] = $userData['store_name'] ?? null;
      $_SESSION['store_balance'] = $userData['store_balance'] ?? 0;
      $_SESSION['store_logo_path'] = $userData['store_logo_path'] ?? '';
    }
    
    $_SESSION['login_time'] = time();
  }
      private function handleLogoUpload($file) {
    if (!$file || $file['error'] !== UPLOAD_ERR_OK) {
      return false;
    }
    
    $uploadDir = UPLOAD_PATH . 'store-logo/';
    if (!is_dir($uploadDir)) {
      mkdir($uploadDir, 0755, true);
    }
    
    $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = 'store_' . uniqid() . '_' . time() . '.' . $extension;
    $uploadPath = $uploadDir . $filename;
    
    if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
      return '/public/uploads/store-logo/' . $filename; 
    }
    
    return false;
  }    
  private function setToastMessage($message, $type = 'success') {
    $_SESSION['toast_message'] = [
      'message' => $message,
      'type' => $type
    ];
  }
  private function createDefaultPushPreferences($userId) {
    try {
      $stmt = $this->db->prepare("
        INSERT INTO push_preferences (user_id, chat_enabled, lelang_enabled, pesanan_enabled)
        VALUES (:user_id, TRUE, TRUE, TRUE)
        ON CONFLICT (user_id) DO NOTHING
      ");
      $stmt->execute(['user_id' => $userId]);
      error_log("Created push_preferences for user $userId");
    } catch (Exception $e) {
      error_log("Failed to create push_preferences for user $userId: " . $e->getMessage());
    }
  }

  private function ensurePushPreferences($userId) {
    try {
      $stmt = $this->db->prepare("SELECT user_id FROM push_preferences WHERE user_id = :user_id");
      $stmt->execute(['user_id' => $userId]);
      
      if (!$stmt->fetch()) {
        $this->createDefaultPushPreferences($userId);
        error_log("Created missing push_preferences for existing user $userId");
      }
    } catch (Exception $e) {
      error_log("Failed to ensure push_preferences for user $userId: " . $e->getMessage());
    }
  }

  private function deletePushSubscription($userId) {
    try {
      $stmt = $this->db->prepare("DELETE FROM push_subscriptions WHERE user_id = :user_id");
      $stmt->execute(['user_id' => $userId]);
    } catch (Exception $e) {
      error_log("Failed to delete push_subscription for user $userId: " . $e->getMessage());
    }
  }

  private function shouldAutoSubscribePush($userId) {
    try {
      $stmt = $this->db->prepare("
        SELECT chat_enabled, lelang_enabled, pesanan_enabled
        FROM push_preferences
        WHERE user_id = :user_id
      ");
      $stmt->execute(['user_id' => $userId]);
      $prefs = $stmt->fetch(PDO::FETCH_ASSOC);
      
      if (!$prefs) {
        return false;
      }
      
      return $prefs['chat_enabled'] || $prefs['lelang_enabled'] || $prefs['pesanan_enabled'];
    } catch (Exception $e) {
      error_log("Failed to check push preferences for user $userId: " . $e->getMessage());
      return false;
    }
  }
}