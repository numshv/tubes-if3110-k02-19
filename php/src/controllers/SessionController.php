<?php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class SessionController {
    private $pdo;
    
    public function __construct() {
        $this->pdo = getDatabase();
    }

    public function checkSession() {
        header('Content-Type: application/json');
        
        if (!isLoggedIn()) {
            echo json_encode([
                'authenticated' => false
            ]);
            return;
        }
        
        try {
            $userId = $_SESSION['user_id'];
            
            $stmt = $this->pdo->prepare(
                "SELECT u.user_id, u.email, u.name, u.role, u.balance, s.store_id 
                 FROM users u 
                 LEFT JOIN store s ON u.user_id = s.user_id 
                 WHERE u.user_id = ?"
            );
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            if (!$user) {
                session_destroy();
                echo json_encode([
                    'authenticated' => false
                ]);
                return;
            }
            
            $this->syncSessionToDatabase($user);
            
            echo json_encode([
                'authenticated' => true,
                'user' => [
                    'userId' => (int)$user['user_id'],
                    'email' => $user['email'],
                    'name' => $user['name'],
                    'role' => $user['role'],
                    'balance' => (float)$user['balance'],
                    'storeId' => $user['store_id'] ? (int)$user['store_id'] : null
                ]
            ]);
        } catch (Exception $e) {
            error_log("Session check error: " . $e->getMessage());
            echo json_encode([
                'authenticated' => false,
                'error' => 'Session check failed'
            ]);
        }
    }
    
    private function syncSessionToDatabase($user) {
        try {
            $sessionId = session_id();
            $expiresAt = date('Y-m-d H:i:s', time() + (24 * 60 * 60)); // 24 hours
            
            $stmt = $this->pdo->prepare(
                "INSERT INTO sessions (session_id, user_id, user_role, user_name, user_email, store_id, created_at, expires_at)
                 VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
                 ON CONFLICT (session_id) 
                 DO UPDATE SET 
                    user_id = EXCLUDED.user_id,
                    user_role = EXCLUDED.user_role,
                    user_name = EXCLUDED.user_name,
                    user_email = EXCLUDED.user_email,
                    store_id = EXCLUDED.store_id,
                    expires_at = EXCLUDED.expires_at"
            );
            $stmt->execute([
                $sessionId,
                $user['user_id'],
                $user['role'],
                $user['name'],
                $user['email'],
                $user['store_id'],
                $expiresAt
            ]);
        } catch (Exception $e) {
            error_log("Session sync error: " . $e->getMessage());
        }
    }
    
    public function cleanupSessions() {
        try {
            $stmt = $this->pdo->prepare(
                "DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP"
            );
            $stmt->execute();
            
            echo json_encode(['success' => true, 'message' => 'Expired sessions cleaned up']);
        } catch (Exception $e) {
            error_log("Session cleanup error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Cleanup failed']);
        }
    }
}
