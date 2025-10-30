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
        header('Content-Type: application/json'); 

        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             http_response_code(401); // Unauthorized
             echo json_encode(['status' => 'error', 'message' => 'Anda harus login sebagai Buyer.']);
             exit;
        }

        $amount = $_POST['amount'] ?? 0;
        $userId = $_SESSION['user_id'];

        $errors = $this->userModel->validateTopUpAmount($amount);

        if (!empty($errors)) {
            http_response_code(400); // Bad Request
            echo json_encode(['status' => 'error', 'message' => implode(', ', array_values($errors))]);
            exit;
        }

        try {
            $success = $this->userModel->addBalance($userId, $amount);

            if ($success) {
                // Ambil balance terbaru
                $updatedUser = $this->userModel->findById($userId);
                $newBalanceFormatted = "Rp " . number_format($updatedUser['balance'] ?? 0);

                echo json_encode([
                    'status' => 'success',
                    'message' => 'Top up balance berhasil!',
                    'new_balance_formatted' => $newBalanceFormatted
                ]);
            } else {
                 http_response_code(500); // Internal Server Error
                echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui balance.']);
            }
        } catch (Exception $e) {
            error_log('API Top up error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
        }
        exit; 
    }

	public function getUserProfile() {
		header('Content-Type: application/json'); 

		if (!isLoggedIn()) {
			http_response_code(401); 
			echo json_encode(['status' => 'error', 'message' => 'Anda harus login.']);
			exit;
		}

		$userId = $_SESSION['user_id'];

		try {
			$user = $this->userModel->findById($userId);

			if ($user) {
				echo json_encode([
					'status' => 'success',
					'data' => [
						'user_id' => $user['user_id'],
						'name' => $user['name'],
						'email' => $user['email'],
						'address' => $user['address'],
					]
				]);
			} else {
				http_response_code(404); // Not Found
				echo json_encode(['status' => 'error', 'message' => 'User tidak ditemukan.']);
			}
		} catch (Exception $e) {
			error_log('API Get User Profile error: ' . $e->getMessage());
			http_response_code(500);
			echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
		}
	}

	// buyer
	public function updateUserProfile() {
		header('Content-Type: application/json');

		if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
			http_response_code(401); 
			echo json_encode(['status' => 'error', 'message' => 'Anda harus login sebagai Buyer.']);
			exit;
		}

		$userId = $_SESSION['user_id'];

		// validasi input
		$name = trim($_POST['name']);
		$address = trim($_POST['address']);
		$newPassword = trim($_POST['newPassword']);
		$oldPassword = trim($_POST['oldPassword']);

		if (!$userId || !$name || !$address || !$newPassword || !$oldPassword) {
			http_response_code(400); 
			echo json_encode(['status' => 'error', 'message' => 'Semua field harus diisi.']);
			exit;
		}

		$userData = [
			'name' => $name,
			'address' => $address,
			'newPassword' => $newPassword,
			'oldPassword' => $oldPassword
		];

		try {
			$user = $this->userModel->findById($userId);

			if ($user) {
				$update = $this->userModel->updateProfile($userId, $userData);
				if ($update) {
					echo json_encode(['status' => 'success', 'message' => 'Profil berhasil diperbarui.']);
				} else {
					http_response_code(400); 
					echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui profil. Periksa kembali data Anda.']);
				}
			}
		} catch (Exception $e) {
			error_log('API Update User Profile error: ' . $e->getMessage());
			http_response_code(500);
			echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
		}
	}
}
?>