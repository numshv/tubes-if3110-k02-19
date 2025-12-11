const express = require("express");
const router = express.Router();
const { verifySession } = require("../middleware/auth");
const auctionService = require("../services/auctionService");

// POST /api/auction/finalize_stop
// Dipanggil oleh PHP Controller untuk menghentikan lelang (Seller Stop) atau otomatis (Timer habis)
router.post("/finalize_stop", async (req, res) => {
    try {
        // Note: Verifikasi ini HANYA digunakan oleh PHP internal. 
        // Anda mungkin perlu otorisasi tambahan jika Node.js API ini terekspos ke publik.
        const { auction_id, store_id, action_type } = req.body; 

        if (!auction_id || !store_id) {
            return res.status(400).json({ success: false, message: "Data tidak lengkap." });
        }
        
        // 1. Dapatkan Bid Tertinggi
        const winnerBid = await auctionService.getHighestBid(auction_id, store_id); 
        
        if (!winnerBid) {
            // Jika tidak ada bid, ini seharusnya tidak terjadi jika validasi PHP benar, 
            // tapi kita akan menangani ini (Mungkin perlu Batalkan, bukan Stop)
            return res.status(400).json({ success: false, message: "Tidak ada bid tertinggi untuk finalisasi." });
        }
        
        // 2. Finalisasi Lelang (Update status, buat order, broadcast)
        // finalizeAuction akan memastikan lelang di-update ke 'ended' dan Order dibuat.
        const result = await auctionService.finalizeAuction(
            auction_id, 
            winnerBid.bidder_id, 
            winnerBid.bid_amount,
            false
        );
        
        if (result.success) {
            auctionService.auctionTimeouts.delete(auction_id);
            
            // Broadcast manual di sini
            const io = auctionService.io;
            io.to(`auction:${auction_id}`).emit("auction:ended", result.auction);
            io.emit("auction:ended_global", { 
                auction_id: parseInt(auction_id), 
                status: 'ended' 
            });
            res.json({ success: true, message: "Lelang berhasil diselesaikan." });
        } else {
            throw new Error(result.error);
        }

    } catch (error) {
        console.error("Error finalizing auction from PHP call:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/auction/list
// Dipanggil oleh React AuctionListPage.jsx
router.get("/list", verifySession, async (req, res) => {
    try {
        const { status, search, page = 1, limit = 20 } = req.query;
        // Logic untuk fetching list auction berdasarkan status, search, dan pagination
        const auctions = await auctionService.getAuctionList(status, search, parseInt(page), parseInt(limit));
        
        res.json({ status: 'success', data: auctions });
    } catch (error) {
        console.error("Error getting auction list:", error);
        res.status(500).json({ status: 'error', message: 'Gagal memuat daftar lelang.' });
    }
});

// POST /api/auction/notify_new
// Dipanggil oleh PHP setelah membuat auction baru untuk broadcast ke semua client
router.post("/notify_new", async (req, res) => {
    try {
        const { auction_id } = req.body;
        
        if (!auction_id) {
            return res.status(400).json({ success: false, message: "auction_id diperlukan" });
        }
        
        // Fetch detail auction yang baru dibuat
        const auctionDetail = await auctionService.getAuctionDetail(auction_id);
        
        if (!auctionDetail) {
            return res.status(404).json({ success: false, message: "Auction tidak ditemukan" });
        }
        
        // Broadcast new auction to all connected clients
        const io = auctionService.io;
        io.emit("auction:new", {
            auction_id: auctionDetail.auction_id,
            product_name: auctionDetail.product_name,
            store_name: auctionDetail.store_name,
            current_price: auctionDetail.current_price,
            status: auctionDetail.status,
            main_image_path: auctionDetail.main_image_path,
            start_time: auctionDetail.start_time,
            end_time: auctionDetail.end_time
        });
        
        console.log(`Broadcasted new auction ${auction_id} to all clients`);
        
        res.json({ success: true, message: "Notifikasi auction baru berhasil dikirim" });
        
    } catch (error) {
        console.error("Error notifying new auction:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/auction/notify_cancelled
// Dipanggil oleh PHP setelah membatalkan auction untuk broadcast ke semua client
router.post("/notify_cancelled", async (req, res) => {
    try {
        const { auction_id } = req.body;
        
        if (!auction_id) {
            return res.status(400).json({ success: false, message: "auction_id diperlukan" });
        }
        
        const io = auctionService.io;

        // Broadcast to specific auction room
        io.to(`auction:${auction_id}`).emit("auction:cancelled", {
            auction_id:  parseInt(auction_id),
            status: 'cancelled'
        });
        
        // Broadcast to list page (global)
        io.emit("auction:ended_global", {
            auction_id:  parseInt(auction_id),
            status: 'cancelled'
        });
        
        console.log(`Broadcasted auction cancellation ${auction_id}`);
        
        res.json({ success: true, message: "Notifikasi pembatalan auction berhasil dikirim" });
        
    } catch (error) {
        console.error("Error notifying auction cancellation:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;