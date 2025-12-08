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

            // validasi waktu
            $startTime = new DateTime($startTimeStr);
            $now = new DateTime();

            // buat auction
            $auctionData = [
                'product_id' => $productId,
                'quantity' => $quantity,
                'starting_price' => $startingPrice,
                'min_increment' => $minIncrement,
                'start_time' => $startTime->format('Y-m-d H:i:s')
            ];

            $auctionId = $this->auctionModel->createAuction($auctionData);

            $this->productModel->deductStock($productId, $quantity);

            echo json_encode([
                'status' => 'success', 
                'message' => 'Lelang berhasil dibuat!',
                'auction_id' => $auctionId
            ]);

        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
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

            $cancelledAuction = $this->auctionModel->cancelAuction($auctionId, $storeId); 

            if ($cancelledAuction) {
                // Restore Stock
                $productId = $cancelledAuction['product_id'];
                $quantity = $cancelledAuction['quantity'];
                
                $this->productModel->restoreStock($productId, $quantity); 
                
                echo json_encode([
                    'status' => 'success',
                    'message' => 'Lelang berhasil dibatalkan. Stok dikembalikan.'
                ]);
            } else {
                throw new Exception("Pembatalan gagal karena kondisi tidak terpenuhi.");
            }

        }
        catch (Exception $e) {
            error_log('Error canceling auction: ' . $e->getMessage());
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    public function stop() {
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
            // Parse JSON body
            $input = json_decode(file_get_contents('php://input'), true);
            
            $auctionId = $input['auction_id'] ?? null;

            if (!$auctionId) {
                throw new Exception("ID lelang tidak valid.");
            }

            $storeId = $_SESSION['store_id'];

            // Panggil method dari model
            $auctionData = $this->auctionModel->stopAuction($auctionId, $storeId);

            echo json_encode([
                'status' => 'success',
                'message' => 'Lelang berhasil dihentikan.',
                'data' => $auctionData
            ]);

        } catch (Exception $e) {
            error_log('Error stopping auction: ' . $e->getMessage());
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }
}
?>