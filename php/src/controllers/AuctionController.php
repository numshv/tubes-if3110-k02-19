<?php

require_once __DIR__ . '/../model/Auction.php';
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class AuctionController {
    private $auctionModel;
    private $productModel;
    private $db;

    public function __construct() {
        $this->db = getDatabase(); 
        $this->auctionModel = new Auction();
        $this->productModel = new Product();
    }

    public function create() {
        header('Content-Type: application/json');

        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
            exit;
        }

        $storeId = $_SESSION['store_id'];
        $productId = $_POST['product_id'] ?? null;
        $quantity = (int)($_POST['quantity'] ?? 0);
        $startingPrice = (int)($_POST['starting_price'] ?? 0);
        $minIncrement = (int)($_POST['min_increment'] ?? 0);
        $startTimeStr = $_POST['start_time'] ?? null;

        try {
            // validasi input
            if (!$productId || $quantity <= 0 || $startingPrice <= 0 || $minIncrement <= 0 || !$startTimeStr) {
                throw new Exception("Semua field harus diisi dengan benar.");
            }

            // validasi produk
            $product = $this->productModel->getProductById($productId);
            if (!$product || $product['store_id'] != $storeId) {
                throw new Exception("Produk tidak valid atau bukan milik Anda.");
            }
            if ($product['stock'] < $quantity) {
                throw new Exception("Stok produk tidak mencukupi. Stok saat ini: " . $product['stock']);
            }
            
            // validasi rule cuma boleh ada 1 auction aktif
            if ($this->auctionModel->hasActiveAuction($storeId)) {
                throw new Exception("Anda hanya boleh memiliki 1 lelang aktif/terjadwal dalam satu waktu.");
            }
            $this->db->beginTransaction();

            $userTimezone = $_SESSION['timezone'] ?? 'Asia/Jakarta';
            $localTz = new DateTimeZone($userTimezone); 
            $utcTz = new DateTimeZone('UTC');

            // waktu Saat Ini di Server (UTC)
            $now = new DateTime('now', $utcTz); 
            
            // interpretasi Waktu Input sebagai WIB
            $startTimeLocal = new DateTime($startTimeStr, $localTz); 
            
            // Konversi Waktu Input Lokal ke UTC untuk perbandingan
            $startTimeUTC = $startTimeLocal->setTimezone($utcTz);

            // LOGGING
            $comparisonResult = ($startTimeUTC->getTimestamp() <= $now->getTimestamp());
            $status = $comparisonResult ? 'active' : 'scheduled';
            
            error_log("--- AUCTION TIME DEBUG ---");
            error_log("1. PHP Default TZ: " . date_default_timezone_get());
            error_log("2. Input Start Time (String): " . $startTimeStr);
            error_log("3. \$now Timestamp (UTC): " . $now->getTimestamp());
            error_log("4. \$startTime Timestamp (Interpreted): " . $startTimeUTC->getTimestamp());
            error_log("5. Perbandingan (Start <= Now): " . ($comparisonResult ? 'TRUE' : 'FALSE'));
            error_log("6. Final Status: " . $status);
            error_log("--------------------------------");
            
            if ($startTimeUTC->getTimestamp() <= $now->getTimestamp()) {
                $status = 'active';
            } else {
                $status = 'scheduled';
            }

            // buat auction
            $auctionData = [
                'product_id' => $productId,
                'quantity' => $quantity,
                'starting_price' => $startingPrice,
                'min_increment' => $minIncrement,
                'start_time' => $startTimeUTC->format('Y-m-d H:i:s'), 
                'status' => $status, 
            ];

            $auctionId = $this->auctionModel->createAuction($auctionData, $this->db);
            $this->productModel->deductStock($productId, $quantity, $this->db);
            $this->db->commit(); 

            $this->notifyNewAuction($auctionId);

            echo json_encode([
                'status' => 'success', 
                'message' => 'Lelang berhasil dibuat!',
                'auction_id' => $auctionId
            ]);

        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }


    /**
     * Notify Node.js about new auction creation
     */
    private function notifyNewAuction($auctionId) {
        $nodeApiUrl = NODE_API_URL . "/api/auction/notify_new";
        $data = [
            'auction_id' => $auctionId
        ];
        $this->callNodeApiAsync($nodeApiUrl, $data);
    }

    /**
     * Asynchronous call to Node.js API (non-blocking)
     */
    private function callNodeApiAsync($url, $data) {
        $jsonData = json_encode($data);
        $ch = curl_init($url);
        
        if ($ch === false) {
            error_log('CURL initialization failed for async call to: ' . $url);
            return;
        }

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonData);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Content-Length: ' . strlen($jsonData)
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT_MS, 500); // 500ms timeout
        curl_setopt($ch, CURLOPT_NOSIGNAL, 1); 
        
        // Execute and don't wait for response
        curl_exec($ch);
        
        if (curl_errno($ch)) {
            error_log('Async Node API call failed: ' . curl_error($ch));
        }
    }

    public function getDetail($auctionId) {
        header('Content-Type: application/json');

        try {
            // Validasi auction ID
            if (!$auctionId || !is_numeric($auctionId)) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'ID lelang tidak valid']);
                exit;
            }

            // Ambil detail auction dengan join ke product, store, dll
            $sql = "SELECT 
                        a.*,
                        p.product_name,
                        p.description,
                        p.main_image_path,
                        s.store_name,
                        s.store_id,
                        u.name as winner_name,
                        (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) as bid_count,
                        (SELECT ab2.bidder_id FROM auction_bids ab2  
                         WHERE ab2.auction_id = a.auction_id         
                         ORDER BY ab2.bid_amount DESC LIMIT 1) as highest_bidder_id, 
                        (SELECT u2.name FROM auction_bids ab2 
                         JOIN users u2 ON ab2.bidder_id = u2.user_id 
                         WHERE ab2.auction_id = a.auction_id 
                         ORDER BY ab2.bid_amount DESC LIMIT 1) as highest_bidder_name
                    FROM auctions a
                    JOIN product p ON a.product_id = p.product_id
                    JOIN store s ON p.store_id = s.store_id
                    LEFT JOIN users u ON a.winner_id = u.user_id
                    WHERE a.auction_id = :auction_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':auction_id' => $auctionId]);
            
            $auction = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($auction['end_time']) {
                $auction['end_time'] = gmdate('Y-m-d\TH:i:s.000\Z', strtotime($auction['end_time']));
            }
            if ($auction['start_time']) {
                $auction['start_time'] = gmdate('Y-m-d\TH:i:s.000\Z', strtotime($auction['start_time']));
            }
            
            if (!$auction) {
                http_response_code(404);
                echo json_encode(['status' => 'error', 'message' => 'Lelang tidak ditemukan']);
                exit;
            }

            // Ambil bid history (latest 10 bids)
            $bidSql = "SELECT 
                            ab.bid_id,
                            ab.bid_amount,
                            ab.bid_time,
                            ab.bidder_id,
                            u.name as user_name
                       FROM auction_bids ab
                       JOIN users u ON ab.bidder_id = u.user_id
                       WHERE ab.auction_id = :auction_id
                       ORDER BY ab.bid_time DESC
                       LIMIT 10";
            
            $bidStmt = $this->db->prepare($bidSql);
            $bidStmt->execute([':auction_id' => $auctionId]);
            $bids = $bidStmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                'status' => 'success',
                'data' => $auction,
                'bids' => $bids
            ]);

        } catch (Exception $e) {
            error_log('Error getting auction detail: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan server: ' . $e->getMessage()]);
        }
    }

    public function cancel() {
        header('Content-Type: application/json');

        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
            exit;
        }

        try {
            $input = json_decode(file_get_contents('php://input'), true);
            $auctionId = $input['auction_id'] ?? null;
            $storeId = $_SESSION['store_id'];

            if (!$auctionId) {
                throw new Exception("ID lelang tidak valid.");
            }
            $this->db->beginTransaction();

            error_log("=== CANCEL AUCTION START ===");
            error_log("Auction ID: " . $auctionId);
            error_log("Store ID: " . $storeId);

            $cancelledAuction = $this->auctionModel->cancelAuction($auctionId, $storeId, $this->db); 

            if ($cancelledAuction) {
                // Restore Stock
                $productId = $cancelledAuction['product_id'];
                $quantity = $cancelledAuction['quantity'];
                
                $this->productModel->restoreStock($productId, $quantity, $this->db); 
                $this->db->commit(); 
                error_log("=== CANCEL SUCCESS ===");
                $this->notifyAuctionCancelled($auctionId);
                
                echo json_encode([
                    'status' => 'success',
                    'message' => 'Lelang berhasil dibatalkan. Stok dikembalikan.'
                ]);
            } else {
                $this->db->rollBack();
                throw new Exception("Pembatalan gagal karena kondisi tidak terpenuhi.");
            }

        }
        catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log('Error canceling auction: ' . $e->getMessage());
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    /**
     * Notify Node.js about auction cancellation
     */
    private function notifyAuctionCancelled($auctionId) {
        $nodeApiUrl = NODE_API_URL . "/api/auction/notify_cancelled";
        
        $data = [
            'auction_id' => $auctionId
        ];
        $this->callNodeApiAsync($nodeApiUrl, $data);
    }

    /**
     * Memanggil Node.js API internal (Asumsi: menggunakan curl)
     */
    private function callNodeApi($url, $data) {
        $ch = curl_init($url);
        
        if ($ch === false) {
             error_log('CURL initialization failed.');
             return ['success' => false, 'message' => 'CURL initialization failed.'];
        }

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        
        if ($response === false) {
            error_log("Node API call failed (CURL Error): URL: $url, Error: $curlError");
            return ['success' => false, 'message' => "Node.js API call failed (CURL: $curlError)"];
        }

        if ($httpCode >= 200 && $httpCode < 300) {
            return json_decode($response, true);
        } else {
            error_log("Node API call failed. URL: $url, HTTP Code: $httpCode, Response: $response");
            return ['success' => false, 'message' => "Node.js API error (Code: $httpCode)"];
        }
    }

    public function stop() {
        header('Content-Type: application/json');

        // verifikasi akses & role
        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
            exit;
        }

        try {
            $input = json_decode(file_get_contents('php://input'), true);
            $auctionId = $input['auction_id'] ?? null;

            if (!$auctionId) {
                throw new Exception("ID lelang tidak valid.");
            }

            $storeId = $_SESSION['store_id'];

            // cek Kepemilikan & Kondisi di sisi PHP
            // hanya memastikan lelangnya milik seller dan masih 'active'
            $auction = $this->auctionModel->getAuctionStatusForStop($auctionId, $storeId); 
            
            if (!$auction) {
                http_response_code(404);
                throw new Exception("Lelang tidak ditemukan, tidak aktif, atau bukan milik Anda.");
            }
            if ((int)$auction['bid_count'] === 0) {
                http_response_code(400);
                throw new Exception("Lelang harus memiliki setidaknya satu bid untuk dihentikan. Gunakan 'Batalkan Lelang'.");
            }
            if ($auction['status'] !== 'active') {
                http_response_code(400);
                throw new Exception("Lelang tidak aktif.");
            }

            $nodeApiUrl = NODE_API_URL . "/api/auction/finalize_stop";
            
            $finalizationData = [
                'auction_id' => $auctionId,
                'store_id' => $storeId, 
                'action_type' => 'stop_seller'
            ];

            $response = $this->callNodeApi($nodeApiUrl, $finalizationData);

            if ($response && $response['success']) {
                echo json_encode(['status' => 'success', 'message' => 'Lelang berhasil dihentikan. Order pemenang dibuat.']);
                exit;
            } else {
                http_response_code(500);
                echo json_encode(['status' => 'error', 'message' => $response['message'] ?? 'Gagal menghentikan lelang melalui Node.js.']);
                exit;
            }

        } catch (Exception $e) {
            if (http_response_code() === 200) http_response_code(400); 
            error_log('Stop Auction error: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    public function getList() {
        header('Content-Type: application/json');

        try {
            $status = $_GET['status'] ?? 'active';
            $search = $_GET['search'] ?? '';

            // Validasi status
            $validStatuses = ['active', 'scheduled', 'ended', 'cancelled'];
            if (!in_array($status, $validStatuses)) {
                $status = 'active';
            }

            $sql = "SELECT 
                        a.auction_id,
                        a.current_price,
                        a.start_time,
                        a.end_time,
                        a.status,
                        p.product_name,
                        p.main_image_path,
                        s.store_name,
                        (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) as bid_count
                    FROM auctions a
                    JOIN product p ON a.product_id = p.product_id
                    JOIN store s ON p.store_id = s.store_id
                    WHERE a.status = :status";

            if (!empty($search)) {
                $sql .= " AND p.product_name ILIKE :search";
            }

            $sql .= " ORDER BY a.start_time DESC";

            $stmt = $this->db->prepare($sql);
            $stmt->bindValue(':status', $status);
            
            if (!empty($search)) {
                $stmt->bindValue(':search', '%' . $search . '%');
            }

            $stmt->execute();
            $auctions = $stmt->fetchAll(PDO::FETCH_ASSOC);

            foreach ($auctions as &$auction) {
                if ($auction['end_time']) {
                    $auction['end_time'] = gmdate('Y-m-d\TH:i:s.000\Z', strtotime($auction['end_time']));
                }
                $auction['start_time'] = gmdate('Y-m-d\TH:i:s.000\Z', strtotime($auction['start_time']));
            }

            error_log('Auction List Query Result Count: ' . count($auctions));
            error_log('First Auction Item Data (JSON): ' . json_encode($auctions[0] ?? null));

            echo json_encode([
                'status' => 'success',
                'data' => $auctions
            ]);

        } catch (Exception $e) {
            error_log('Error getting auction list: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'status' => 'error',
                'message' => 'Terjadi kesalahan server'
            ]);
        }
    }

    public function checkAuctionStatus() {
        header('Content-Type: application/json');

        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            // Cek apakah ada auction aktif/scheduled
            $hasActive = $this->auctionModel->hasActiveAuction($storeId);
            
            // Ambil detail auction aktif jika ada
            $activeAuction = null;
            if ($hasActive) {
                $activeAuction = $this->auctionModel->getActiveAuctionDetails($storeId);
            }

            echo json_encode([
                'status' => 'success',
                'has_active_auction' => $hasActive,
                'active_auction' => $activeAuction
            ]);

        } catch (Exception $e) {
            error_log('Error checking auction status: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'status' => 'error',
                'message' => 'Terjadi kesalahan server'
            ]);
        }
    }

    public function getBids($auctionId) {
        header('Content-Type: application/json');

        try {
            $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;

            $bidSql = "SELECT 
                            ab.bid_id,
                            ab.bid_amount,
                            ab.bid_time,
                            ab.bidder_id,
                            u.name as user_name
                    FROM auction_bids ab
                    JOIN users u ON ab.bidder_id = u.user_id
                    WHERE ab.auction_id = :auction_id
                    ORDER BY ab.bid_time DESC
                    LIMIT :limit OFFSET :offset";
            
            $stmt = $this->db->prepare($bidSql);
            $stmt->bindValue(':auction_id', $auctionId, PDO::PARAM_INT);
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            
            $bids = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                'status' => 'success',
                'bids' => $bids,
                'has_more' => count($bids) === $limit
            ]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }
}
?>