<?php

require_once __DIR__ . '/../config.php';

class Auction {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
    }

    /**
     * Helper: Sub-query untuk mendapatkan bid count
     */
    private function getBidCountSubQuery() {
        return "(SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) AS bid_count";
    }

    /**
     * Cek apakah toko ini memiliki lelang yang sedang aktif atau terjadwal.
     * Janlup seller hanya dapat memiliki 1 auction aktif dalam satu waktu.
     */
    public function hasActiveAuction($storeId) {
        try {
            $sql = "SELECT COUNT(*) FROM auctions a
                    JOIN product p ON a.product_id = p.product_id
                    WHERE p.store_id = :store_id 
                    AND a.status IN ('active', 'scheduled')";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':store_id' => $storeId]);
            
            return $stmt->fetchColumn() > 0;
        } catch (PDOException $e) {
            error_log('Error checking active auctions: ' . $e->getMessage());
            return true; 
        }
    }

    /**
     * Membuat lelang baru
     */
    public function createAuction($data) {
        try {
            $this->db->beginTransaction();

            $sql = "INSERT INTO auctions (
                        product_id, starting_price, current_price, 
                        min_increment, quantity, start_time, status, created_at
                    ) VALUES (
                        :product_id, :starting_price, :starting_price,
                        :min_increment, :quantity, :start_time, :status, NOW()
                    ) RETURNING auction_id";

            // Tentukan status awal
            $now = new DateTime();
            $startTime = new DateTime($data['start_time']);
            $status = ($startTime <= $now) ? 'active' : 'scheduled';

            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':product_id' => $data['product_id'],
                ':starting_price' => $data['starting_price'],
                ':min_increment' => $data['min_increment'],
                ':quantity' => $data['quantity'],
                ':start_time' => $data['start_time'],
                ':status' => $status
            ]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            $this->db->commit();
            return $result['auction_id'];

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to create auction: ' . $e->getMessage());
            throw new Exception('Gagal membuat lelang.');
        }
    }

    /**
     * Mendapatkan detail lelang aktif/terjadwal untuk toko ini.
     */
    public function getActiveAuctionDetails($storeId) {
        try {
            $sql = "SELECT a.auction_id, a.product_id, a.status, " . $this->getBidCountSubQuery() . "
                    FROM auctions a
                    JOIN product p ON a.product_id = p.product_id
                    WHERE p.store_id = :store_id 
                    AND a.status IN ('active', 'scheduled')
                    LIMIT 1"; 
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':store_id' => $storeId]);
            
            return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
        } catch (PDOException $e) {
            error_log('Error fetching active auction details: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Membatalkan lelang (Hanya jika belum ada bid).
     */

    public function cancelAuction($auctionId, $storeId) {
        try {
            $this->db->beginTransaction();

            // 1. Cek kepemilikan dan status (scheduled/active)
            $sqlCheck = "SELECT a.auction_id, a.product_id, a.quantity, " . $this->getBidCountSubQuery() . "
                        FROM auctions a 
                        JOIN product p ON a.product_id = p.product_id
                        WHERE a.auction_id = :auction_id 
                        AND p.store_id = :store_id 
                        AND a.status IN ('scheduled', 'active')";
            
            $stmtCheck = $this->db->prepare($sqlCheck);
            $stmtCheck->bindValue(':auction_id', (int)$auctionId, PDO::PARAM_INT);
            $stmtCheck->bindValue(':store_id', (int)$storeId, PDO::PARAM_INT);
            $stmtCheck->execute();

            $auction = $stmtCheck->fetch(PDO::FETCH_ASSOC);

            if (!$auction) {
                $this->db->rollBack();
                throw new Exception("Lelang tidak ditemukan, status tidak valid, atau bukan milik Anda.");
            }

            // Cek apakah ada bid (bid_count didapat dari sub-query)
            if ((int)$auction['bid_count'] > 0) {
                $this->db->rollBack();
                throw new Exception("Tidak bisa membatalkan lelang yang sudah ada penawar.");
            }

            // 2. Update status lelang DAN simpan cancel_reason
            $sqlUpdate = "UPDATE auctions 
                        SET status = 'cancelled', 
                            end_time = NOW()
                        WHERE auction_id = :auction_id";
            
            $stmtUpdate = $this->db->prepare($sqlUpdate);
            $stmtUpdate->bindValue(':auction_id', (int)$auctionId, PDO::PARAM_INT);
            $stmtUpdate->execute();

            if ($stmtUpdate->rowCount() === 0) {
                $this->db->rollBack();
                throw new Exception("Gagal update status lelang.");
            }

            $this->db->commit();
            return $auction;

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to cancel auction: ' . $e->getMessage());
            throw $e; 
        }
    }
    

    /**
     * Menghentikan lelang (Jika sudah ada bid).
     */
    public function stopAuction($auctionId, $storeId) {
        try {
            $this->db->beginTransaction();

            // 1. Cek kepemilikan, status ('active'), dan bid_count > 0
            $sqlCheck = "SELECT a.auction_id, a.status, a.winner_id, " . $this->getBidCountSubQuery() . ",
                                (SELECT u.name FROM users u WHERE u.user_id = a.winner_id) as winner_name
                        FROM auctions a 
                        JOIN product p ON a.product_id = p.product_id
                        WHERE a.auction_id = :auction_id 
                        AND p.store_id = :store_id 
                        AND a.status = 'active'";
            
            $stmtCheck = $this->db->prepare($sqlCheck);
            $stmtCheck->bindValue(':auction_id', (int)$auctionId, PDO::PARAM_INT);
            $stmtCheck->bindValue(':store_id', (int)$storeId, PDO::PARAM_INT);
            $stmtCheck->execute();
            
            $auction = $stmtCheck->fetch(PDO::FETCH_ASSOC);

            if (!$auction) {
                $this->db->rollBack();
                throw new Exception("Lelang tidak ditemukan, tidak aktif, atau bukan milik Anda.");
            }

            if ((int)$auction['bid_count'] == 0) {
                $this->db->rollBack();
                throw new Exception("Gunakan fitur batalkan untuk lelang tanpa penawar.");
            }
            
            // 2. Update status lelang
            $sqlUpdate = "UPDATE auctions 
                        SET status = 'ended', 
                            end_time = NOW() 
                        WHERE auction_id = :auction_id";
            
            $stmtUpdate = $this->db->prepare($sqlUpdate);
            $stmtUpdate->bindValue(':auction_id', (int)$auctionId, PDO::PARAM_INT);
            $stmtUpdate->execute();
            
            // TODO: Create order otomatis untuk pemenang & Kurangi stok produk
            
            $this->db->commit();
            return $auction;

        } catch (Exception $e) {
            $this->db->rollBack();
            error_log('Failed to stop auction: ' . $e->getMessage());
            throw $e;
        }
    }
}