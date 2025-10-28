<?php

require_once __DIR__ . '/../model/User.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php'; // For isLoggedIn

class UserController {
    private $db;
    private $userModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->userModel = new User();
    }

    public function topUpBalance() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/');
            return;
        }

        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             $this->redirect('/login', 'Anda harus login sebagai Buyer untuk top up.', 'error');
             return;
        }

        $amount = $_POST['amount'] ?? 0;
        $userId = $_SESSION['user_id'];

        $errors = $this->userModel->validateTopUpAmount($amount);

        if (!empty($errors)) {
            $errorMessage = implode(', ', array_values($errors));
            $this->redirect('/', 'Top up gagal: ' . $errorMessage, 'error');
            return;
        }

        try {
            $success = $this->userModel->addBalance($userId, $amount);

            if ($success) {
                $this->redirect('/', 'Top up balance berhasil!');
            } else {
                $this->redirect('/', 'Top up balance gagal. Silakan coba lagi.', 'error');
            }
        } catch (Exception $e) {
            error_log('Top up error: ' . $e->getMessage());
            $this->redirect('/', 'Terjadi kesalahan saat top up.', 'error');
        }
    }

    private function redirect($url, $message = null, $messageType = 'success') {
        if ($message) {
            $_SESSION['flash_message'] = [
                'message' => $message,
                'type' => $messageType
            ];
        }
        header('Location: ' . $url);
        exit;
    }
}
?>