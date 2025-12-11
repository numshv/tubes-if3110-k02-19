const AuctionService = require("../services/auctionService"); 
const { checkSocketFeatureAccess } = require("../middleware/auth");

class AuctionSocketHandler {
  constructor(io) {
    this.io = io;
    this.auctionService = AuctionService;
    this.auctionService.setIo(io);  
  }

  initialize() {
    this.io.on("connection", (socket) => {
      this.setupEventHandlers(socket);
    });
  }

  setupEventHandlers(socket) {
    // Join a specific auction room
    socket.on("auction:join", async (data) => {
      await this.handleJoinAuction(socket, data);
    });

    // Leave a specific auction room
    socket.on("auction:leave", async (data) => {
      await this.handleLeaveAuction(socket, data);
    });

    // Place a bid
    socket.on("auction:place_bid", async (data) => {
      await this.handlePlaceBid(socket, data);
    });

    // Seller action: Stop Auction Now (Immediate end, PHP action also exists)
    // Walaupun aksi utama di PHP, kita bisa buat socket untuk sinkronisasi segera
  }

  // Handle joining an auction room
  async handleJoinAuction(socket, { auctionId }) {
    if (!auctionId) return;

    try {
      const access = await checkSocketFeatureAccess(
        socket.user.userId,
        "auction_enabled"
      );
      if (!access.allowed) {
        socket.emit("auction:feature_disabled", {
          message: access.reason,
          isGlobal: access.isGlobal,
        });
        return;
      }

      const roomKey = `auction:${auctionId}`;
      socket.join(roomKey);

      // TODO: Sinkronisasi status timer awal
      // Jika lelang aktif dan ada bid, pastikan klien tahu sisa waktu 15 detik
      // Tapi untuk simplicity, biarkan FE yang handle countdown setelah join.

      console.log(`User ${socket.user.userId} joined auction room ${roomKey}`);
      socket.emit("auction:joined", { auctionId: parseInt(auctionId) });
    } catch (error) {
      console.error("Error joining auction room:", error);
      socket.emit("auction:error", { message: "Gagal bergabung ke lelang" });
    }
  }

  // Handle leaving an auction room
  async handleLeaveAuction(socket, { auctionId }) {
    const roomKey = `auction:${auctionId}`;
    socket.leave(roomKey);
    console.log(`User ${socket.user.userId} left auction room ${roomKey}`);
  }

  // Handle placing a bid
  async handlePlaceBid(socket, { auction_id, bid_amount }) {
    const userId = socket.user.userId;

      console.log('=== BID ATTEMPT ===');
      console.log('User ID:', userId);
      console.log('Auction ID:', auction_id);
      console.log('Bid Amount:', bid_amount);
      console.log('User Role:', socket.user.role);

    try {
      if (socket.user.role !== "BUYER") {
        socket.emit("auction:error", { message: "Hanya buyer yang bisa bid" });
        return;
      }

      const result = await this.auctionService.placeBid(
        auction_id,
        bid_amount,
        userId
      );
      console.log('Service result:', JSON.stringify(result, null, 2));
      if (!result.success) {
        socket.emit("auction:error", { message: result.message });
        return;
      }
      console.log('✅ Bid success! Broadcasting...');
      // Success: Broadcast pembaruan ke room lelang
      const roomKey = `auction:${auction_id}`;

      // 1. Broadcast pembaruan harga (update current price, bidder name, bid count)
      this.io.to(roomKey).emit("auction:update", result.auctionUpdate);

      this.io.emit("auction:update_global", {
          auction_id: result.auctionUpdate.auction_id,
          current_price: result.auctionUpdate.current_price,
          bid_count: result.auctionUpdate.bid_count,
          end_time: result.auctionUpdate.end_time  // ✅ INI YANG PENTING
      });

      // 2. Broadcast bid baru ke bid history
      this.io.to(roomKey).emit("auction:bid_history", {
        ...result.bid,
        user_name: socket.user.name, // Tambahkan nama untuk tampilan
      });

      // 3. Emit update balance ke user yang bid (untuk update UI Balance)
      // Note: checkSession di FE juga akan me-refresh balance. Tapi ini lebih cepat.
      socket.emit("auction:balance_update_success"); // Pemicu checkSession di FE

      console.log(`Bid placed by ${userId} on auction ${auction_id}`);
    } catch (error) {
      console.error("Error handling bid:", error);
      socket.emit("auction:error", { message: "Gagal memproses bid" });
    }
  }
}

module.exports = AuctionSocketHandler;