<?php

require_once __DIR__ . '/../model/Order.php';
require_once __DIR__ . '/../includes/utils.php';

class OrderController {
  private $orderModel;

  public function __construct() {
      $this->orderModel = new Order();
  }

  public function showOrderHistory() {
    if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
      $this->redirect('/login');
      return;
    }

    $userId = $_SESSION['user_id'];
    $status = $_GET['status'] ?? 'all';
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = 10;
    $offset = ($page - 1) * $limit;

    $orders = $this->orderModel->getOrdersByBuyer($userId, $status, $limit, $offset);
    $totalOrders = $this->orderModel->getOrdersCountByBuyer($userId, $status);
    $totalPages = ceil($totalOrders / $limit);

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
        'pagination' => [
            'current' => $page,
            'total' => $totalPages,
            'hasNext' => $page < $totalPages,
            'hasPrev' => $page > 1
        ]
    ];

    include __DIR__ . '/../pages/order-history.php';
  }

  public function getOrderDetail() {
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
    header('Content-Type: application/json');

    try {
      if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
        echo json_encode(['status' => 'error', 'message' => 'Dilarang']);
        return;
      }
  
      $userId = $_SESSION['user_id'];
      $status = $_GET['status'] ?? 'all';
      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = 10;
      $offset = ($page - 1) * $limit;
  
      $orders = $this->orderModel->getOrdersByBuyer($userId, $status, $limit, $offset);
      $totalOrders = $this->orderModel->getOrdersCountByBuyer($userId, $status);
      $totalPages = ceil($totalOrders / $limit);
  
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
          'pagination' => [
            'current' => $page,
            'total' => $totalPages,
            'hasNext' => $page < $totalPages,
            'hasPrev' => $page > 1
          ]
        ]
      ]);
    } catch (Exception $e) {
      error_log('API Filter Orders error: ' . $e->getMessage());
      http_response_code(500);
      echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server.']);
    }

  }

  public function markAsReceived() {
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

      $success = $this->orderModel->updateOrderStatus($orderId, 'received');
      
      if ($success) {
        echo json_encode(['status' => 'success', 'message' => 'Pesanan berhasil ditandai sebagai diterima']);
      } else {
        echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui status pesanan']);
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
}