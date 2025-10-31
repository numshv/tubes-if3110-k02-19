<?php
require_once __DIR__ . '/../model/Order.php';

class OrderController {
    private $db;
    private $orderModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->orderModel = new Order();
    }

    public function manage() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            header('Location: /login');
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $orderCounts = $this->orderModel->getOrderCountByStatus($storeId);
            
            require __DIR__ . '/../pages/seller/orders.php';
        } catch (Exception $e) {
            error_log('Error loading orders page: ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    public function getOrders() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $status = $_GET['status'] ?? 'all';
            $search = $_GET['search'] ?? null;
            $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
            $limit = 10;
            $offset = ($page - 1) * $limit;
            
            $orders = $this->orderModel->getOrdersByStoreId($storeId, $status, $search, $limit, $offset);
            
            $totalCount = 0;
            if (!empty($orders)) {
                $totalCount = $orders[0]['total_count'];
                foreach ($orders as &$order) {
                    unset($order['total_count']);
                }
            }
            
            $totalPages = ceil($totalCount / $limit);
            
            echo json_encode([
                'status' => 'success',
                'data' => $orders,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => $totalPages,
                    'total_count' => $totalCount,
                    'per_page' => $limit
                ]
            ]);

        } catch (Exception $e) {
            error_log('Error fetching orders: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function getOrderDetail($orderId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            $order = $this->orderModel->getOrderDetailByIdForStore($orderId, $storeId);
            
            if (!$order) {
                echo json_encode(['status' => 'error', 'message' => 'Order tidak ditemukan.']);
                exit;
            }
            
            echo json_encode(['status' => 'success', 'data' => $order]);

        } catch (Exception $e) {
            error_log('Error fetching order detail: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function approve($orderId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            $success = $this->orderModel->approveOrder($orderId, $storeId);
            
            if ($success) {
                echo json_encode(['status' => 'success', 'message' => 'Order berhasil disetujui.']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Gagal menyetujui order.']);
            }

        } catch (Exception $e) {
            error_log('Error approving order: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function reject($orderId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            if (!isset($_POST['reason']) || trim($_POST['reason']) === '') {
                echo json_encode(['status' => 'error', 'message' => 'Alasan penolakan wajib diisi.']);
                exit;
            }
            
            $reason = trim($_POST['reason']);
            $success = $this->orderModel->rejectOrder($orderId, $storeId, $reason);
            
            if ($success) {
                echo json_encode(['status' => 'success', 'message' => 'Order berhasil ditolak dan saldo buyer dikembalikan.']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Gagal menolak order.']);
            }

        } catch (Exception $e) {
            error_log('Error rejecting order: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function setDelivery($orderId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            if (!isset($_POST['delivery_time']) || trim($_POST['delivery_time']) === '') {
                echo json_encode(['status' => 'error', 'message' => 'Waktu pengiriman wajib diisi.']);
                exit;
            }
            
            $deliveryTime = trim($_POST['delivery_time']);
            $success = $this->orderModel->setDeliveryTime($orderId, $storeId, $deliveryTime);
            
            if ($success) {
                echo json_encode(['status' => 'success', 'message' => 'Status order berhasil diubah ke On Delivery.']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Gagal mengubah status order.']);
            }

        } catch (Exception $e) {
            error_log('Error setting delivery time: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function getOrderCounts() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            $counts = $this->orderModel->getOrderCountByStatus($storeId);
            
            // Calculate total
            $counts['all'] = array_sum($counts);
            
            echo json_encode(['status' => 'success', 'data' => $counts]);

        } catch (Exception $e) {
            error_log('Error fetching order counts: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    private function showErrorPage() {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>Terjadi kesalahan.</p>";
    }
}
?>
