<?php

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../config/midtrans.php';
require_once __DIR__ . '/../includes/utils.php';

class PaymentController {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
        MidtransConfig::init();
    }

    public function getClientKey() {
        header('Content-Type: application/json');
        echo json_encode([
            'status' => 'success',
            'client_key' => MidtransConfig::getClientKey()
        ]);
    }

    public function createTopUpTransaction() {
        header('Content-Type: application/json');

        if (!isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
            exit;
        }

        try {
            $data = json_decode(file_get_contents('php://input'), true);
            $amount = intval($data['amount'] ?? 0);

            if ($amount < 10000) {
                echo json_encode(['status' => 'error', 'message' => 'Minimum top-up adalah Rp 10.000']);
                exit;
            }

            if ($amount > 100000000) {
                echo json_encode(['status' => 'error', 'message' => 'Maximum top-up adalah Rp 100.000.000']);
                exit;
            }

            $userId = $_SESSION['user_id'];
            $userName = $_SESSION['user_name'];
            $userEmail = $_SESSION['user_email'];

            $orderId = 'TOPUP-' . $userId . '-' . time() . '-' . rand(1000, 9999);

            $stmt = $this->db->prepare("
                INSERT INTO payment_transactions (user_id, order_id, gross_amount, transaction_status, created_at, updated_at)
                VALUES (:user_id, :order_id, :gross_amount, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ");
            $stmt->execute([
                'user_id' => $userId,
                'order_id' => $orderId,
                'gross_amount' => $amount
            ]);

            $transactionDetails = [
                'order_id' => $orderId,
                'gross_amount' => $amount,
            ];

            $itemDetails = [
                [
                    'id' => 'TOPUP',
                    'price' => $amount,
                    'quantity' => 1,
                    'name' => 'Top Up Saldo'
                ]
            ];

            $customerDetails = [
                'first_name' => $userName,
                'email' => $userEmail,
            ];

            $params = [
                'transaction_details' => $transactionDetails,
                'item_details' => $itemDetails,
                'customer_details' => $customerDetails,
            ];

            $snapToken = \Midtrans\Snap::getSnapToken($params);

            echo json_encode([
                'status' => 'success',
                'snap_token' => $snapToken,
                'order_id' => $orderId,
                'amount' => $amount
            ]);

        } catch (Exception $e) {
            error_log('Midtrans create transaction error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Failed to create transaction: ' . $e->getMessage()]);
        }
    }

    public function handleNotification() {
        header('Content-Type: application/json');

        try {
            // 1. Ambil data JSON dari Midtrans
            $json = file_get_contents('php://input');
            $notification = json_decode($json);

            if (!$notification) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Invalid JSON']);
                exit;
            }

            // 2. Verifikasi Signature Key (KEAMANAN)
            // Validasi bahwa request benar-benar dari Midtrans, bukan hacker
            $serverKey = \Midtrans\Config::$serverKey; // Pastikan ini mengambil Server Key dari config
            $orderId = $notification->order_id;
            $statusCode = $notification->status_code;
            $grossAmount = $notification->gross_amount;
            $reqSignature = $notification->signature_key;

            // Rumus Signature Midtrans: SHA512(order_id + status_code + gross_amount + ServerKey)
            $mySignature = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);

            if ($mySignature !== $reqSignature) {
                error_log("Invalid Signature Key for Order: $orderId");
                http_response_code(403); // Forbidden
                echo json_encode(['status' => 'error', 'message' => 'Invalid Signature']);
                exit;
            }

            // 3. Ambil data transaksi
            $transactionStatus = $notification->transaction_status;
            $paymentType = $notification->payment_type;
            $fraudStatus = $notification->fraud_status ?? 'accept';
            $transactionTime = $notification->transaction_time;

            // 4. Cek Order ID di Database
            $stmt = $this->db->prepare("SELECT * FROM payment_transactions WHERE order_id = :order_id");
            $stmt->execute(['order_id' => $orderId]);
            $transaction = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$transaction) {
                http_response_code(404);
                echo json_encode(['status' => 'error', 'message' => 'Transaction not found']);
                exit;
            }

            // Jika status sudah settlement, jangan diproses lagi (biar saldo ga nambah 2x)
            if ($transaction['transaction_status'] == 'settlement') {
                echo json_encode(['status' => 'success', 'message' => 'Already settled']);
                exit;
            }

            $userId = $transaction['user_id'];
            $amount = $transaction['gross_amount'];
            $newStatus = $transactionStatus; // Default

            // 5. Logika Update Status (Requirement No. 5)
            $isSuccess = false;

            if ($transactionStatus == 'capture') {
                if ($paymentType == 'credit_card') {
                    if ($fraudStatus == 'challenge') {
                        $newStatus = 'challenge';
                    } else {
                        $newStatus = 'settlement';
                        $isSuccess = true;
                    }
                }
            } else if ($transactionStatus == 'settlement') {
                $newStatus = 'settlement';
                $isSuccess = true;
            } else if ($transactionStatus == 'pending') {
                $newStatus = 'pending';
            } else if ($transactionStatus == 'deny') {
                $newStatus = 'failed';
            } else if ($transactionStatus == 'expire') {
                $newStatus = 'expired';
            } else if ($transactionStatus == 'cancel') {
                $newStatus = 'failed';
            }

            // 6. Update Database
            // Update Transaction Status
            $this->updateTransactionStatus($orderId, $newStatus, $paymentType, $transactionTime, $json);

            // Jika Sukses, Tambah Saldo User (Requirement No. 4)
            if ($isSuccess) {
                $this->addBalanceToUser($userId, $amount);
            }

            error_log("Webhook Success: Order $orderId status updated to $newStatus");
            echo json_encode(['status' => 'success']);

        } catch (Exception $e) {
            error_log('Webhook Error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    } 

    public function checkPaymentStatus() {
        header('Content-Type: application/json');

        if (!isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        $orderId = $_GET['order_id'] ?? null;

        if (!$orderId) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Order ID required']);
            exit;
        }

        try {
            $stmt = $this->db->prepare("
                SELECT * FROM payment_transactions 
                WHERE order_id = :order_id AND user_id = :user_id
            ");
            $stmt->execute([
                'order_id' => $orderId,
                'user_id' => $_SESSION['user_id']
            ]);
            $transaction = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$transaction) {
                http_response_code(404);
                echo json_encode(['status' => 'error', 'message' => 'Transaction not found']);
                exit;
            }

            try {
                $status = \Midtrans\Transaction::status($orderId);
                $transactionStatus = $status->transaction_status;
                $fraudStatus = $status->fraud_status ?? 'accept';
                
                error_log("Midtrans status check: $orderId - $transactionStatus");
                
                if ($transactionStatus == 'settlement' || 
                    ($transactionStatus == 'capture' && $fraudStatus == 'accept')) {
                    
                    if ($transaction['transaction_status'] != 'settlement') {
                        $this->updateTransactionStatus(
                            $orderId, 
                            'settlement', 
                            $status->payment_type ?? $transaction['payment_type'],
                            $status->transaction_time ?? date('Y-m-d H:i:s'),
                            json_encode($status)
                        );
                        $this->addBalanceToUser($transaction['user_id'], $transaction['gross_amount']);
                        error_log("Balance updated for order: $orderId");
                    }
                } else {
                    $this->updateTransactionStatus(
                        $orderId, 
                        $transactionStatus, 
                        $status->payment_type ?? $transaction['payment_type'],
                        $status->transaction_time ?? date('Y-m-d H:i:s'),
                        json_encode($status)
                    );
                }
                
                $currentStatus = $transactionStatus == 'settlement' || 
                                ($transactionStatus == 'capture' && $fraudStatus == 'accept') 
                                ? 'settlement' : $transactionStatus;
                
            } catch (Exception $e) {
                error_log("Midtrans status check error: " . $e->getMessage());
                $currentStatus = $transaction['transaction_status'];
            }

            echo json_encode([
                'status' => 'success',
                'transaction_status' => $currentStatus,
                'amount' => $transaction['gross_amount'],
                'payment_type' => $transaction['payment_type'],
                'transaction_time' => $transaction['transaction_time']
            ]);

        } catch (Exception $e) {
            error_log('Check payment status error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    private function updateTransactionStatus($orderId, $status, $paymentType, $transactionTime, $midtransResponse) {
        $stmt = $this->db->prepare("
            UPDATE payment_transactions 
            SET transaction_status = :status,
                payment_type = :payment_type,
                transaction_time = :transaction_time,
                settlement_time = :settlement_time,
                midtrans_response = :midtrans_response,
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = :order_id
        ");

        $settlementTime = ($status == 'settlement') ? date('Y-m-d H:i:s') : null;

        $stmt->execute([
            'status' => $status,
            'payment_type' => $paymentType,
            'transaction_time' => $transactionTime,
            'settlement_time' => $settlementTime,
            'midtrans_response' => $midtransResponse,
            'order_id' => $orderId
        ]);
    }

    private function addBalanceToUser($userId, $amount) {
        try {
            $stmt = $this->db->prepare("SELECT balance FROM users WHERE user_id = :user_id");
            $stmt->execute(['user_id' => $userId]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            $stmt = $this->db->prepare("
                UPDATE users 
                SET balance = balance + :amount,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = :user_id
            ");
            $stmt->execute([
                'amount' => $amount,
                'user_id' => $userId
            ]);

            if (isset($_SESSION['user_id']) && $_SESSION['user_id'] == $userId) {
                $_SESSION['user_balance'] = $user['balance'] + $amount;
            }

            error_log("Balance added to user $userId: $amount");
        } catch (Exception $e) {
            error_log("Error adding balance: " . $e->getMessage());
            throw $e;
        }
    }
}
