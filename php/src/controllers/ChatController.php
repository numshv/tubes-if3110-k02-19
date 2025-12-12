<?php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class ChatController {
    private $pdo;
    
    public function __construct() {
        $this->pdo = getDatabase();
    }
    
    // Start a chat with a store
    public function startChat() {
        if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
            http_response_code(403);
            echo json_encode(['error' => 'Unauthorized']);
            return;
        }
        
        $storeId = $_POST['store_id'] ?? null;
        if (!$storeId) {
            http_response_code(400);
            echo json_encode(['error' => 'Store ID is required']);
            return;
        }
        
        try {
            $stmt = $this->pdo->prepare("SELECT store_id, store_name FROM store WHERE store_id = ?");
            $stmt->execute([$storeId]);
            $store = $stmt->fetch();
            
            if (!$store) {
                http_response_code(404);
                echo json_encode(['error' => 'Store not found']);
                return;
            }
            
            $buyerId = $_SESSION['user_id'];
            
            $stmt = $this->pdo->prepare(
                "SELECT * FROM chat_room WHERE store_id = ? AND buyer_id = ?"
            );
            $stmt->execute([$storeId, $buyerId]);
            $room = $stmt->fetch();
            
            if (!$room) {
                $stmt = $this->pdo->prepare(
                    "INSERT INTO chat_room (store_id, buyer_id, created_at, updated_at) 
                     VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)"
                );
                $stmt->execute([$storeId, $buyerId]);
            }
            
            echo json_encode([
                'success' => true,
                'store_id' => (int)$storeId,
                'buyer_id' => (int)$buyerId,
                'store_name' => $store['store_name'],
                'redirect_url' => "/app/chat?store={$storeId}&buyer={$buyerId}"
            ]);
        } catch (Exception $e) {
            error_log("Start chat error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Internal server error']);
        }
    }

    public function getUnreadCount($buyerId = null, $storeId = null) {
        $isDirectCall = ($buyerId !== null || $storeId !== null);
        
        if (!$isDirectCall && !isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['error' => 'Unauthorized']);
            return;
        }
        
        try {
            if ($isDirectCall) {
                if ($storeId !== null) {
                    $stmt = $this->pdo->prepare(
                        "SELECT COUNT(*) as count FROM chat_messages cm
                         JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
                         WHERE cr.store_id = ? AND cm.sender_type = 'BUYER' AND cm.is_read = FALSE"
                    );
                    $stmt->execute([$storeId]);
                } else {
                    $stmt = $this->pdo->prepare(
                        "SELECT COUNT(*) as count FROM chat_messages cm
                         JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
                         WHERE cr.buyer_id = ? AND cm.sender_type = 'STORE' AND cm.is_read = FALSE"
                    );
                    $stmt->execute([$buyerId]);
                }
                $result = $stmt->fetch();
                return ['count' => (int)($result['count'] ?? 0)];
            }
            
            $userId = $_SESSION['user_id'];
            $role = $_SESSION['user_role'];
            
            if ($role === 'BUYER') {
                $stmt = $this->pdo->prepare(
                    "SELECT COUNT(*) as count FROM chat_messages cm
                     JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
                     WHERE cr.buyer_id = ? AND cm.sender_type = 'STORE' AND cm.is_read = FALSE"
                );
                $stmt->execute([$userId]);
            } else if ($role === 'SELLER') {
                $storeStmt = $this->pdo->prepare("SELECT store_id FROM store WHERE user_id = ?");
                $storeStmt->execute([$userId]);
                $store = $storeStmt->fetch();
                
                if (!$store) {
                    echo json_encode(['count' => 0]);
                    return;
                }
                
                $stmt = $this->pdo->prepare(
                    "SELECT COUNT(*) as count FROM chat_messages cm
                     JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
                     WHERE cr.store_id = ? AND cm.sender_type = 'BUYER' AND cm.is_read = FALSE"
                );
                $stmt->execute([$store['store_id']]);
            } else {
                echo json_encode(['count' => 0]);
                return;
            }
            
            $result = $stmt->fetch();
            echo json_encode(['count' => (int)$result['count']]);
        } catch (Exception $e) {
            error_log("Get unread count error: " . $e->getMessage());
            if ($isDirectCall) {
                return ['count' => 0];
            }
            http_response_code(500);
            echo json_encode(['error' => 'Internal server error']);
        }
    }
    
    public function checkFeatureStatus() {
        if (!isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['error' => 'Unauthorized']);
            return;
        }
        
        try {
            $userId = $_SESSION['user_id'];
            
            $stmt = $this->pdo->prepare(
                "SELECT is_enabled, reason FROM user_feature_access 
                 WHERE user_id IS NULL AND feature_name = 'chat_enabled'"
            );
            $stmt->execute();
            $global = $stmt->fetch();
            
            if ($global && !$global['is_enabled']) {
                echo json_encode([
                    'enabled' => false,
                    'reason' => $global['reason'] ?? "Fitur sedang dinonaktifkan",
                    'isGlobal' => true
                ]);
                return;
            }
            
            $stmt = $this->pdo->prepare(
                "SELECT is_enabled, reason FROM user_feature_access 
                 WHERE user_id = ? AND feature_name = 'chat_enabled'"
            );
            $stmt->execute([$userId]);
            $userFlag = $stmt->fetch();
            
            if ($userFlag && !$userFlag['is_enabled']) {
                echo json_encode([
                    'enabled' => false,
                    'reason' => $userFlag['reason'] ?? 'Fitur dinonaktifkan untuk akun Anda',
                    'isGlobal' => false
                ]);
                return;
            }
            
            echo json_encode(['enabled' => true]);
        } catch (Exception $e) {
            error_log("Check feature status error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Internal server error']);
        }
    }
}
