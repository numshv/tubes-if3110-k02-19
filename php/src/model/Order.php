<?php

require_once __DIR__ . '/../config.php';

class Order {
  private $db;

  public function __construct() {
    $this->db = getDatabase();
  }

  public function getOrdersByBuyer($buyerId, $status = null) {
    try {
      $sql = "SELECT o.*, s.store_name, s.store_logo_path 
              FROM orders o 
              JOIN store s ON o.store_id = s.store_id 
              WHERE o.buyer_id = :buyer_id";
      
      $params = [':buyer_id' => $buyerId];
      
      if ($status && $status !== 'all') {
        $sql .= " AND o.status = :status";
        $params[':status'] = $status;
      }
      
      $sql .= " ORDER BY o.created_at DESC";

      $stmt = $this->db->prepare($sql);
      foreach ($params as $key => $value) {
        if ($key === ':limit' || $key === ':offset') {
          $stmt->bindValue($key, $value, PDO::PARAM_INT);
        } else {
          $stmt->bindValue($key, $value);
        }
      }
      $stmt->execute();

      return $stmt->fetchAll();
    } catch (PDOException $e) {
      error_log('Fetching buyer orders failed: ' . $e->getMessage());
      return [];
    }
  }

  public function getOrderItems($orderId) {
    try {
      $sql = "SELECT oi.*, p.product_name, p.main_image_path, p.description 
              FROM order_items oi 
              JOIN product p ON oi.product_id = p.product_id 
              WHERE oi.order_id = :order_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId]);

      return $stmt->fetchAll();
    } catch (PDOException $e) {
      error_log('Fetching order items failed: ' . $e->getMessage());
      return [];
    }
  }

  public function getOrderDetail($orderId) {
    try {
      if (!is_numeric($orderId)) {
        throw new Exception('Invalid order ID');
      }

      $sql = "SELECT o.*, s.store_name, s.store_logo_path, u.name as buyer_name 
              FROM orders o 
              JOIN store s ON o.store_id = s.store_id 
              JOIN users u ON o.buyer_id = u.user_id 
              WHERE o.order_id = :order_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId]);
      $order = $stmt->fetch();

      if (!$order) {
        return null;
      }

      $order['items'] = $this->getOrderItems($orderId);
      
      return $order;
    } catch (PDOException $e) {
      error_log('Fetching order detail failed: ' . $e->getMessage());
      return null;
    }
  }

  public function getOrdersCountByBuyer($buyerId, $status = null) {
    try {
      $sql = "SELECT COUNT(*) as total FROM orders WHERE buyer_id = :buyer_id";
      $params = [':buyer_id' => $buyerId];
      
      if ($status && $status !== 'all') {
        $sql .= " AND status = :status";
        $params[':status'] = $status;
      }

      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);
      $result = $stmt->fetch();

      return $result ? (int)$result['total'] : 0;
    } catch (PDOException $e) {
      error_log('Counting buyer orders failed: ' . $e->getMessage());
      return 0;
    }
  }

  public function updateOrderStatus($orderId, $status, $rejectReason = '') {
    try {
      $sql = "UPDATE orders SET status = :status";
      $params = [':order_id' => $orderId, ':status' => $status];

      if ($status === 'rejected') {
        $sql .= ", reject_reason = :reject_reason";
        $params[':reject_reason'] = $rejectReason;
      } elseif ($status === 'approved') {
        $sql .= ", confirmed_at = NOW()";
      } elseif ($status === 'on_delivery') {
        $sql .= ", delivery_time = NOW()";
      } elseif ($status === 'received') {
        $sql .= ", received_at = NOW()";
      }

      $sql .= " WHERE order_id = :order_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute($params);

      return $stmt->rowCount() > 0;
    } catch (PDOException $e) {
      error_log('Updating order status failed: ' . $e->getMessage());
      return false;
    }
  }

  public function updateStoreBalance($orderId) {
    try {
      $sql = "UPDATE store
              SET balance = balance + o.total_price
              FROM orders o
              WHERE o.order_id = :order_id AND o.store_id = store.store_id";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId]);
      return $stmt->rowCount() > 0;
    } catch (PDOException $e) {
      error_log('Updating store balance failed: ' . $e->getMessage());
      return false;
    }
  }

  public function getOrderStatuses() {
    return [
      'waiting_approval' => 'Waiting Approval',
      'approved' => 'Approved',
      'on_delivery' => 'On Delivery',
      'received' => 'Received',
      'rejected' => 'Rejected'
    ];
  }

  public function calculateRefundAmount($orderId) {
    try {
      $order = $this->getOrderById($orderId);
      if (!$order || $order['status'] !== 'rejected') {
        return 0;
      }

      return $order['total_price'];
    } catch (Exception $e) {
      error_log('Calculating refund amount failed: ' . $e->getMessage());
      return 0;
    }
  }

  public function getOrderById($orderId) {
    try {
      $sql = "SELECT * FROM orders WHERE order_id = :order_id";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId]);

      return $stmt->fetch() ?: null;
    } catch (PDOException $e) {
      error_log('Fetching order by ID failed: ' . $e->getMessage());
      return null;
    }
  }

  public function isOrderOwner($orderId, $userId) {
    try {
      $sql = "SELECT COUNT(*) as count FROM orders WHERE order_id = :order_id AND buyer_id = :user_id";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId, ':user_id' => $userId]);
      $result = $stmt->fetch();

      return $result && $result['count'] > 0;
    } catch (PDOException $e) {
      error_log('Checking order ownership failed: ' . $e->getMessage());
      return false;
    }
  }

  public function getOrderSummaryByBuyer($buyerId) {
    try {
      $sql = "SELECT 
                status,
                COUNT(*) as count,
                COALESCE(SUM(total_price), 0) as total_amount
              FROM orders 
              WHERE buyer_id = :buyer_id 
              GROUP BY status";

      $stmt = $this->db->prepare($sql);
      $stmt->execute([':buyer_id' => $buyerId]);

      $summary = [];
      $results = $stmt->fetchAll();
      
      foreach ($results as $row) {
        $summary[$row['status']] = [
          'count' => (int)$row['count'],
          'total_amount' => (int)$row['total_amount']
        ];
      }

      return $summary;
    } catch (PDOException $e) {
      error_log('Getting order summary failed: ' . $e->getMessage());
      return [];
    }
  }

  public function getDeliveryInfo($orderId) {
    try {
      $sql = "SELECT delivery_time, status FROM orders WHERE order_id = :order_id";
      $stmt = $this->db->prepare($sql);
      $stmt->execute([':order_id' => $orderId]);
      $order = $stmt->fetch();

      if (!$order) {
        return null;
      }

      $info = [
        'status' => $order['status'],
        'delivery_time' => $order['delivery_time'],
        'is_delivery_time_passed' => false,
        'can_mark_received' => false
      ];

      if ($order['status'] === 'on_delivery' && $order['delivery_time']) {
        $deliveryTime = new DateTime($order['delivery_time']);
        $currentTime = new DateTime();
        
        $info['is_delivery_time_passed'] = $currentTime > $deliveryTime;
        $info['can_mark_received'] = $info['is_delivery_time_passed'];
        $info['delivery_time_formatted'] = $deliveryTime->format('d M Y, H:i');
      }

      return $info;
    } catch (Exception $e) {
      error_log('Getting delivery info failed: ' . $e->getMessage());
      return null;
    }
  }

    public function createOrder($buyerId, $storeId, $totalPrice, $shippingAddress) {
        $sql = "INSERT INTO orders (buyer_id, store_id, total_price, shipping_address, status, created_at)
                VALUES (:buyer_id, :store_id, :total_price, :shipping_address, 'waiting_approval', NOW())
                RETURNING order_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':buyer_id' => $buyerId,
            ':store_id' => $storeId,
            ':total_price' => $totalPrice,
            ':shipping_address' => $shippingAddress
        ]);
        
        $result = $stmt->fetch();
        return $result ? $result['order_id'] : false;
    }

    public function createOrderItem($orderId, $productId, $quantity, $priceAtOrder) {
        $sql = "INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
                VALUES (:order_id, :product_id, :quantity, :price_at_order, :subtotal)";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            ':order_id' => $orderId,
            ':product_id' => $productId,
            ':quantity' => $quantity,
            ':price_at_order' => $priceAtOrder,
            ':subtotal' => $quantity * $priceAtOrder
        ]);
    }
    
    public function getOrdersByStoreId($storeId, $status = null, $search = null, $limit = 10, $offset = 0) {
        try {
            $sql = "SELECT DISTINCT
                        o.order_id,
                        o.buyer_id,
                        o.shipping_address,
                        o.status,
                        o.total_price,
                        o.created_at,
                        o.delivery_time,
                        o.reject_reason,
                        u.name as buyer_name,
                        u.email as buyer_email,
                        
                        (CASE o.status
                            WHEN 'waiting_approval' THEN 1
                            WHEN 'approved' THEN 2
                            WHEN 'on_delivery' THEN 3
                            WHEN 'received' THEN 4
                            WHEN 'rejected' THEN 5
                        END) AS status_priority
                        
                    FROM orders o
                    INNER JOIN users u ON o.buyer_id = u.user_id
                    INNER JOIN order_items oi ON o.order_id = oi.order_id
                    INNER JOIN product p ON oi.product_id = p.product_id
                    WHERE p.store_id = :store_id
                    AND p.deleted_at IS NULL";
            
            $params = [':store_id' => $storeId];
            
            if ($status && $status !== 'all') {
                $sql .= " AND o.status = :status";
                $params[':status'] = $status;
            }
            
            if ($search) {
                $sql .= " AND (CAST(o.order_id AS VARCHAR) LIKE :search OR LOWER(u.name) LIKE :search_lower)";
                $params[':search'] = '%' . $search . '%';
                $params[':search_lower'] = '%' . strtolower($search) . '%';
            }
            
            $sql .= " ORDER BY 
                        status_priority,
                        o.created_at DESC";
            
            $countStmt = $this->db->prepare($sql);
            $countStmt->execute($params);
            $allResults = $countStmt->fetchAll(PDO::FETCH_ASSOC);
            $totalCount = count($allResults);
            
            $sql .= " LIMIT :limit OFFSET :offset";
            $params[':limit'] = $limit;
            $params[':offset'] = $offset;
            
            $stmt = $this->db->prepare($sql);
            
            foreach ($params as $key => $value) {
                if ($key === ':limit' || $key === ':offset') {
                    $stmt->bindValue($key, $value, PDO::PARAM_INT);
                } else {
                    $stmt->bindValue($key, $value);
                }
            }
            
            $stmt->execute();
            $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($orders as &$order) {
                $order['total_count'] = $totalCount;
                $order['items'] = $this->getOrderItemsSummary($order['order_id'], $storeId);
            }
            
            return $orders;

        } catch (PDOException $e) {
            error_log('Failed to fetch orders: ' . $e->getMessage());
            throw new Exception('Failed to fetch orders: ' . $e->getMessage());
        }
    }

    private function getOrderItemsSummary($orderId, $storeId) {
        try {
            $sql = "SELECT 
                        oi.quantity,
                        p.product_name
                    FROM order_items oi
                    INNER JOIN product p ON oi.product_id = p.product_id
                    WHERE oi.order_id = :order_id
                    AND p.store_id = :store_id
                    AND p.deleted_at IS NULL
                    ORDER BY oi.order_item_id ASC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':order_id' => $orderId,
                ':store_id' => $storeId
            ]);
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);

        } catch (PDOException $e) {
            error_log('Failed to fetch order items summary: ' . $e->getMessage());
            return [];
        }
    }
    
    public function getOrderDetailByIdForStore($orderId, $storeId) {
        try {
            $sql = "SELECT DISTINCT
                        o.*,
                        u.name as buyer_name,
                        u.email as buyer_email
                    FROM orders o
                    INNER JOIN users u ON o.buyer_id = u.user_id
                    INNER JOIN order_items oi ON o.order_id = oi.order_id
                    INNER JOIN product p ON oi.product_id = p.product_id
                    WHERE o.order_id = :order_id
                    AND p.store_id = :store_id
                    AND p.deleted_at IS NULL";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':order_id' => $orderId,
                ':store_id' => $storeId
            ]);
            
            $order = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$order) {
                return null;
            }
            
            $sql_items = "SELECT 
                        oi.*,
                        p.product_name,
                        p.main_image_path
                    FROM order_items oi
                    INNER JOIN product p ON oi.product_id = p.product_id
                    WHERE oi.order_id = :order_id
                    AND p.store_id = :store_id
                    AND p.deleted_at IS NULL";
            
            $stmt_items = $this->db->prepare($sql_items);
            $stmt_items->execute([
                ':order_id' => $orderId,
                ':store_id' => $storeId
            ]);
            
            $order['items'] = $stmt_items->fetchAll(PDO::FETCH_ASSOC);
            
            return $order;

        } catch (PDOException $e) {
            error_log('Failed to fetch order detail: ' . $e->getMessage());
            throw new Exception('Failed to fetch order detail: ' . $e->getMessage());
        }
    }

    public function approveOrder($orderId, $storeId) {
        try {
            $this->db->beginTransaction();

            $order = $this->getOrderDetailByIdForStore($orderId, $storeId);
            if (!$order || $order['status'] !== 'waiting_approval') {
                throw new Exception('Order tidak valid atau status salah');
            }
            
            $sql = "UPDATE orders 
                    SET status = 'approved', 
                        confirmed_at = NOW()
                    WHERE order_id = :order_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':order_id' => $orderId]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to approve order: ' . $e->getMessage());
            throw $e;
        }
    }

    public function rejectOrder($orderId, $storeId, $reason) {
        try {
            $this->db->beginTransaction();

            $order = $this->getOrderDetailByIdForStore($orderId, $storeId);
            if (!$order || $order['status'] !== 'waiting_approval') {
                throw new Exception('Order tidak valid atau status salah');
            }
            
            foreach ($order['items'] as $item) {
                $sql_stock = "UPDATE product SET stock = stock + :quantity WHERE product_id = :product_id";
                $stmt_stock = $this->db->prepare($sql_stock);
                $stmt_stock->execute([
                    ':quantity' => $item['quantity'],
                    ':product_id' => $item['product_id']
                ]);
            }
            
            $sql_refund = "UPDATE users 
                           SET balance = balance + :amount 
                           WHERE user_id = :buyer_id";
            $stmt_refund = $this->db->prepare($sql_refund);
            $stmt_refund->execute([
                ':amount' => $order['total_price'],
                ':buyer_id' => $order['buyer_id']
            ]);
            
            $sql_order = "UPDATE orders 
                          SET status = 'rejected', 
                              reject_reason = :reason,
                              confirmed_at = NOW()
                          WHERE order_id = :order_id";
            $stmt_order = $this->db->prepare($sql_order);
            $stmt_order->execute([
                ':reason' => $reason,
                ':order_id' => $orderId
            ]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to reject order: ' . $e->getMessage());
            throw $e;
        }
    }

    public function setDeliveryTime($orderId, $storeId, $deliveryTime) {
        try {
            $this->db->beginTransaction();            $order = $this->getOrderDetailByIdForStore($orderId, $storeId);
            if (!$order || $order['status'] !== 'approved') {
                throw new Exception('Order tidak valid atau status salah');
            }
            
            $sql = "UPDATE orders 
                    SET status = 'on_delivery', 
                        delivery_time = :delivery_time
                    WHERE order_id = :order_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':delivery_time' => $deliveryTime,
                ':order_id' => $orderId
            ]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to set delivery time: ' . $e->getMessage());
            throw $e;
        }
    }
    

    public function getOrderCountByStatus($storeId) {
        try {
            $sql = "SELECT 
                        o.status,
                        COUNT(DISTINCT o.order_id) as count
                    FROM orders o
                    INNER JOIN order_items oi ON o.order_id = oi.order_id
                    INNER JOIN product p ON oi.product_id = p.product_id
                    WHERE p.store_id = :store_id
                    AND p.deleted_at IS NULL
                    GROUP BY o.status";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':store_id' => $storeId]);
            
            $counts = [
                'all' => 0,
                'waiting_approval' => 0,
                'approved' => 0,
                'on_delivery' => 0,
                'received' => 0,
                'rejected' => 0
            ];
            
            $total = 0;
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                if (isset($counts[$row['status']])) {
                    $count = (int)$row['count'];
                    $counts[$row['status']] = $count;
                    $total += $count;
                }
            }
            $counts['all'] = $total;
            
            return $counts;

        } catch (PDOException $e) {
            error_log('Failed to fetch order counts: ' . $e->getMessage());
            throw new Exception('Failed to fetch order counts: ' . $e->getMessage());
        }
    }
}
?>