<?php

require_once __DIR__ . '/../model/Order.php';
require_once __DIR__ . '/../includes/utils.php';

class OrderController {
  private $orderModel;
  private $db;
  public function __construct() {
      $this->orderModel = new Order();
      $this->db = getDatabase();
  }

  public function showOrderHistory() {
    if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
      redirectToError(401, 'Silakan login terlebih dahulu');
      return;
    }

    $userId = $_SESSION['user_id'];
    $status = $_GET['status'] ?? 'all';

    $orders = $this->orderModel->getOrdersByBuyer($userId, $status);
    $totalOrders = $this->orderModel->getOrdersCountByBuyer($userId, $status);

    foreach ($orders as &$order) {
        $order['items'] = $this->orderModel->getOrderItems($order['order_id']);
    }

    $orderSummary = $this->orderModel->getOrderSummaryByBuyer($userId);
    $statusOptions = $this->orderModel->getOrderStatuses();

    $pageData = [
        'title' => 'Order History',
        'orders' => $orders,
        'currentStatus' => $status,
        'statusOptions' => $statusOptions,
        'orderSummary' => $orderSummary,
        'totalOrders' => $totalOrders
    ];

    include __DIR__ . '/../pages/order-history.php';
  }

  public function getOrderDetails() {
    if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
      redirectToError(401, 'Silakan login sebagai Buyer terlebih dahulu');
    }

    header('Content-Type: application/json');

    try {
      if (!isLoggedIn()) {
        echo json_encode(['status' => 'error', 'message' => 'Dilarang']);
        return;
      }
  
      $orderId = $_GET['id'] ?? null;
      $userId = $_SESSION['user_id'];
  
      if (!$orderId || !is_numeric($orderId)) {
        echo json_encode(['status' => 'error', 'message' => 'ID Pesanan tidak valid']);
        return;
      }
  
      if (!$this->orderModel->isOrderOwner($orderId, $userId)) {
        echo json_encode(['status' => 'error', 'message' => 'Akses ditolak']);
        return;
      }
  
      $orderDetail = $this->orderModel->getOrderDetail($orderId);
      
      if (!$orderDetail) {
        echo json_encode(['status' => 'error', 'message' => 'Pesanan tidak ditemukan']);
        return;
      }
        
      if ($orderDetail['status'] === 'rejected') {
        $orderDetail['refund_amount'] = $this->orderModel->calculateRefundAmount($orderId);
      }
  
      $orderDetail['created_at_formatted'] = date('d M Y, H:i', strtotime($orderDetail['created_at']));
      if ($orderDetail['delivery_time']) {
        $orderDetail['delivery_time_formatted'] = date('d M Y, H:i', strtotime($orderDetail['delivery_time']));
      }
      
      echo json_encode(['status' => 'success', 'data' => $orderDetail]);
    } catch (Exception $e) {
      error_log('API Get Order Detail error: ' . $e->getMessage());
      http_response_code(500);
      echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
    }

  }

  public function filterOrders() {
    if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
      redirectToError(401, 'Silakan login sebagai Buyer terlebih dahulu');
    }

    header('Content-Type: application/json');

    try {
      if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
        echo json_encode(['status' => 'error', 'message' => 'Dilarang']);
        return;
      }
  
      $userId = $_SESSION['user_id'];
      $status = $_GET['status'] ?? 'all';
  
      $orders = $this->orderModel->getOrdersByBuyer($userId, $status);
      $totalOrders = $this->orderModel->getOrdersCountByBuyer($userId, $status);
  
      foreach ($orders as &$order) {
        $order['items'] = $this->orderModel->getOrderItems($order['order_id']);
        $order['created_at_formatted'] = date('d M Y', strtotime($order['created_at']));
        
        if ($order['status'] === 'on_delivery') {
          $deliveryInfo = $this->orderModel->getDeliveryInfo($order['order_id']);
          if ($deliveryInfo) {
            $order['can_mark_received'] = $deliveryInfo['can_mark_received'];
            $order['is_delivery_time_passed'] = $deliveryInfo['is_delivery_time_passed'];
            $order['delivery_time_formatted'] = $deliveryInfo['delivery_time_formatted'] ?? '';
          }
        }
      }
  
      echo json_encode([
        'status' => 'success',
        'data' => [
          'orders' => $orders,
          'totalOrders' => $totalOrders
        ]
      ]);
    } catch (Exception $e) {
      error_log('API Filter Orders error: ' . $e->getMessage());
      http_response_code(500);
      echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
    }

  }

  public function markAsReceived() {
    if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
      redirectToError(401, 'Silakan login sebagai Buyer terlebih dahulu');
    }

    header('Content-Type: application/json');

    try {
      if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
        echo json_encode(['status' => 'error', 'message' => 'Dilarang']);
        return;
      }

      $orderId = $_POST['order_id'] ?? null;
      
      if (!$orderId || !is_numeric($orderId)) {
        echo json_encode(['status' => 'error', 'message' => 'Order ID tidak valid']);
        return;
      }
      $userId = $_SESSION['user_id'];
      
      if (!$this->orderModel->isOrderOwner($orderId, $userId)) {
        echo json_encode(['status' => 'error', 'message' => 'Akses dilarang']);
        return;
      }

      $order = $this->orderModel->getOrderById($orderId);
      if (!$order || $order['status'] !== 'on_delivery') {
        echo json_encode(['status' => 'error', 'message' => 'Pesanan tidak dapat ditandai sebagai diterima']);
        return;
      }

      $updateOrder = $this->orderModel->updateOrderStatus($orderId, 'received');

      if (!$updateOrder) {
        echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui status pesanan']);
        return;
      }
      
      $success = $this->orderModel->updateStoreBalance(($orderId));
      
      if ($success) {
        $stmtOwner = $this->db->prepare("SELECT user_id FROM store WHERE store_id = ?");
        $stmtOwner->execute([$order['store_id']]);
        $seller = $stmtOwner->fetch();

        if ($seller) {
            sendPushToNode('notify/order-status', [
                'userId'  => $seller['user_id'],
                'orderId' => $orderId,
                'status'  => 'received'
            ]);
        }
        echo json_encode(['status' => 'success', 'message' => 'Pesanan berhasil ditandai sebagai diterima']);
      } else {
        echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui status pesanan dan store balance']);
      }
    } catch (Exception $e) {
      error_log('API Mark As Received error: ' . $e->getMessage());
      http_response_code(500);
      echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
    }
  }

  private function redirect($url) {
    header('Location: ' . $url);
    exit;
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
                $orderInfo = $this->orderModel->getOrderDetailByIdForStore($orderId, $storeId);
                  
                if ($orderInfo) {
                    sendPushToNode('notify/order-status', [
                        'userId'  => $orderInfo['buyer_id'],
                        'orderId' => $orderId,
                        'status'  => 'approved'
                    ]);
                }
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
                $orderInfo = $this->orderModel->getOrderDetailByIdForStore($orderId, $storeId);
                  
                if ($orderInfo) {
                    sendPushToNode('notify/order-status', [
                        'userId'  => $orderInfo['buyer_id'],
                        'orderId' => $orderId,
                        'status'  => 'rejected'
                    ]);
                }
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
                $orderInfo = $this->orderModel->getOrderDetailByIdForStore($orderId, $storeId);
          
                sendPushToNode('notify/order-status', [
                    'userId' => $orderInfo['buyer_id'],
                    'orderId' => $orderId,
                    'status' => 'on_delivery'
                ]);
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
