<?php

require_once __DIR__ . '/../config.php';

class Auction {
    private $db;

    public function __construct() {
        $this->db = getDatabase();
    }

    /**
     * Cek apakah toko ini memiliki lelang yang sedang aktif atau terjadwal.
     * janlup seller hanya dapat memiliki 1 auction aktif dalam satu waktu.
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
            return true; // Block creation on error for safety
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
}
?>