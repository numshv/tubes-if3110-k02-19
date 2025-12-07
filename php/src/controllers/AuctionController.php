<?php

require_once __DIR__ . '/../model/Auction.php';
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class AuctionController {
    private $auctionModel;
    private $productModel;

    public function __construct() {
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
        // $endTimeStr = $_POST['end_time'] ?? null;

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
            // $endTime = new DateTime($endTimeStr);
            $now = new DateTime();

            // if ($endTime <= $startTime) {
            //     throw new Exception("Waktu selesai harus lebih besar dari waktu mulai.");
            // }
            // if ($endTime <= $now) {
            //     throw new Exception("Waktu selesai harus di masa depan.");
            // }

            // buat auction
            $auctionData = [
                'product_id' => $productId,
                'quantity' => $quantity,
                'starting_price' => $startingPrice,
                'min_increment' => $minIncrement,
                'start_time' => $startTime->format('Y-m-d H:i:s')
                // 'end_time' => $endTime->format('Y-m-d H:i:s')
            ];

            $auctionId = $this->auctionModel->createAuction($auctionData);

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
}
?>