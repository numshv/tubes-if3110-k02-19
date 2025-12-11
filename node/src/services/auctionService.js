const pool = require("../config/database");
const pushService = require("./pushNotification"); 
const { checkSocketFeatureAccess } = require("../middleware/auth");

class AuctionService {
  constructor() {
    // Map untuk melacak timeout 15 detik per lelang
    this.auctionTimeouts = new Map();
    this.scheduledCheckTimeouts = new Map();
  }

  async placeBid(auctionId, bidAmount, userId) {
    const client = await pool.connect();
    let result = { success: false, message: "" };

    try {
      await client.query("BEGIN");

      // 1. Verifikasi Status Lelang dan Ambil Detail
      // Query auction dengan FOR UPDATE (lock auction row)
      const auctionQuery = `
        SELECT a.status, a.current_price, a.min_increment, a.winner_id, a.product_id
        FROM auctions a
        WHERE a.auction_id = $1 FOR UPDATE
      `;
      const auctionRes = await client.query(auctionQuery, [auctionId]);
      const auction = auctionRes.rows[0];

      if (!auction) {
        throw new Error("Lelang tidak ditemukan");
      }
      if (auction.status !== "active") {
        throw new Error(`Lelang tidak aktif (Status: ${auction.status})`);
      }

      // Query terpisah untuk mendapatkan highest bidder (tanpa FOR UPDATE)
      const highestBidderQuery = `
        SELECT ab.bidder_id, u.balance as current_bidder_balance
        FROM auction_bids ab
        JOIN users u ON ab.bidder_id = u.user_id
        WHERE ab.auction_id = $1 AND ab.bid_amount = $2
        LIMIT 1
      `;
      const highestBidderRes = await client.query(highestBidderQuery, [auctionId, auction.current_price]);
      const currentHighestBidder = highestBidderRes.rows[0];
      
      const currentHighestBidderId = currentHighestBidder?.bidder_id || 0;

      if (currentHighestBidderId === userId) {
        throw new Error("Anda sudah memegang bid tertinggi saat ini");
      }

      const minBid = auction.current_price + auction.min_increment;
      if (bidAmount < minBid) {
        throw new Error(`Minimum bid adalah Rp ${minBid.toLocaleString("id-ID")}`);
      }

      // 2. Ambil Saldo Buyer Baru
      const userBalanceRes = await client.query(
        `SELECT balance, name FROM users WHERE user_id = $1 FOR UPDATE`,
        [userId]
      );
      const user = userBalanceRes.rows[0];

      if (user.balance < bidAmount) {
        throw new Error("Saldo tidak cukup");
      }

      // 3. Proses Transaksi
      const oldHighestBidderId = currentHighestBidderId;
      const oldHighestBid = auction.current_price;

      // a. Refund saldo ke bidder lama (jika ada dan bukan starting price)
      if (oldHighestBidderId !== 0 && oldHighestBidderId !== userId) {
        await client.query(
          `UPDATE users SET balance = balance + $1 WHERE user_id = $2`,
          [oldHighestBid, oldHighestBidderId]
        );
        // Kirim Notifikasi Outbid (Asynchronous)
        this.sendOutbidNotification(oldHighestBidderId, auctionId, bidAmount);
      }

      // b. Kurangi saldo bidder baru
      await client.query(
        `UPDATE users SET balance = balance - $1 WHERE user_id = $2`,
        [bidAmount, userId]
      );

      // c. Catat bid baru
      const bidRes = await client.query(
        `INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time)
         VALUES ($1, $2, $3, NOW())
         RETURNING *`,
        [auctionId, userId, bidAmount]
      );

        const newEndTime = new Date(Date.now() + 15000);

        console.log('=== BACKEND END_TIME DEBUG ===');
        console.log('Current server time:', new Date().toISOString());
        console.log('New end_time:', newEndTime.toISOString());
        console.log('New end_time (ms):', newEndTime.getTime());
        console.log('==============================');

        await client.query(
        `UPDATE auctions 
        SET current_price = $1, end_time = $2 
        WHERE auction_id = $3`,
        [bidAmount, newEndTime, auctionId]
        );

      await client.query("COMMIT");

      // 4. Setelah Commit: Reset dan Mulai Timer 15 detik
      this.resetAuctionTimer(auctionId, bidRes.rows[0]);

      console.log('=== PLACE BID DEBUG ===');
        console.log('Auction ID:', auctionId);
        console.log('Bid Amount:', bidAmount);
        console.log('User ID:', userId);
        // console.log('Current Price:', currentPrice);
        // console.log('Min Bid:', minBid);
        // console.log('User Balance:', userBalance);

      result = {
        success: true,
        bid: bidRes.rows[0],
        auctionUpdate: {
          auction_id: auctionId,
          current_price: bidAmount,
          bid_count: (await this.getBidCount(auctionId)).count,
          highest_bidder_name: user.name,
          highest_bidder_id: userId,
          end_time: newEndTime.toISOString(),
        },
        oldHighestBidderId,
        
      };
    } catch (error) {
      await client.query("ROLLBACK");
      console.error(`Error placing bid for auction ${auctionId}:`, error);
      result = { success: false, message: error.message };
    } finally {
      client.release();
    }
    return result;
  }

  // Mendapatkan jumlah bid (untuk update di frontend)
  async getBidCount(auctionId) {
    const res = await pool.query(
      `SELECT COUNT(*) FROM auction_bids WHERE auction_id = $1`,
      [auctionId]
    );
    return { count: parseInt(res.rows[0].count) };
  }

  // Reset timer 15 detik
  resetAuctionTimer(auctionId, latestBid) {
    // Clear existing timer
    if (this.auctionTimeouts.has(auctionId)) {
      clearTimeout(this.auctionTimeouts.get(auctionId));
    }

    // Set new timer (15 seconds)
    const timer = setTimeout(async () => {
      await this.endAuction(auctionId, latestBid);
    }, 15000); 

    this.auctionTimeouts.set(auctionId, timer);

    console.log(`Timer reset for auction ${auctionId}`);

    this.io.emit("auction:update_global", {
        auction_id: auctionId,
        status: 'active',
        bid_count: latestBid ? 1 : 0,
        has_bids: true
    });
  }

  // Logika Mengakhiri Lelang (Otomatis setelah 15 detik)
  async endAuction(auctionId, latestBid) {
    console.log(`Auction ${auctionId} ending automatically.`);
    
    this.auctionTimeouts.delete(auctionId);

    try {
        const statusCheck = await pool.query(
            `SELECT status FROM auctions WHERE auction_id = $1`,
            [auctionId]
        );
        
        if (statusCheck.rows[0]?.status === 'ended') {
            console.log(`Auction ${auctionId} already ended, skipping`);
            return; 
        }
        
        const winnerId = latestBid.bidder_id;
        const winningPrice = latestBid.bid_amount;

        console.log(`Finalizing auction ${auctionId} - Winner: ${winnerId}, Price: ${winningPrice}`);

        const finalizationResult = await this.finalizeAuction(auctionId, winnerId, winningPrice);
        
        console.log(`Auction ${auctionId} finalized successfully`);
        
        // // Broadcast winner
        // this.io.to(`auction:${auctionId}`).emit("auction:ended", finalizationResult.auction);
        
        // // Broadcast ke list page juga
        // this.io.emit("auction:ended_global", {
        //     auction_id: auctionId,
        //     status: 'ended'
        // });
        
        this.sendWinNotification(winnerId, auctionId);
        
    } catch (error) {
        console.error(`Failed to finalize auction ${auctionId}:`, error);
        this.io.to(`auction:${auctionId}`).emit("auction:error", {
            message: "Gagal menyelesaikan lelang otomatis. Silakan hubungi admin.",
        });
    }
  }
  
  async finalizeAuction(auctionId, winnerId, winningPrice, shouldBroadcast = true) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        
        console.log(`[finalizeAuction] Starting for auction ${auctionId}`);
        
        // 1. Ambil detail lelang & pemenang
        const auctionRes = await client.query(
            `SELECT a.product_id, a.quantity, a.status, p.store_id
            FROM auctions a
            JOIN product p ON a.product_id = p.product_id
            WHERE a.auction_id = $1 FOR UPDATE`,
            [auctionId]
        );
        const auction = auctionRes.rows[0];
        
        if (!auction) {
            throw new Error("Lelang tidak ditemukan");
        }

        console.log(`[finalizeAuction] Auction status: ${auction.status}`);

        // 2. Tandai Lelang sebagai 'ended' dan tetapkan pemenang
        const end_time = new Date();
        await client.query(
            `UPDATE auctions SET status = 'ended', winner_id = $1, end_time = $2 WHERE auction_id = $3`,
            [winnerId, end_time, auctionId]
        );
        
        console.log(`[finalizeAuction] Auction marked as ended`);

        // 3. Ambil informasi buyer dan store
        const orderDataRes = await client.query(
            `SELECT u.address, u.name as buyer_name, s.store_name
             FROM users u
             CROSS JOIN store s
             WHERE u.user_id = $1 AND s.store_id = $2`,
            [winnerId, auction.store_id]
        );
        const buyerInfo = orderDataRes.rows[0];
        
        if (!buyerInfo) {
            throw new Error("Data Buyer atau Store tidak ditemukan");
        }

        console.log(`[finalizeAuction] Buyer info retrieved: ${buyerInfo.buyer_name}`);
        
        // 4. Buat Order Baru (Status 'approved')
        const orderRes = await client.query(
            `INSERT INTO orders (buyer_id, store_id, total_price, shipping_address, status, confirmed_at, created_at)
             VALUES ($1, $2, $3, $4, 'approved', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             RETURNING order_id`,
            [winnerId, auction.store_id, winningPrice, buyerInfo.address || 'Alamat belum diisi']
        );
        const orderId = orderRes.rows[0].order_id;
        
        console.log(`[finalizeAuction] Order created: ${orderId}`);
        
        // 5. Buat Order Item
        await client.query(
            `INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
             VALUES ($1, $2, $3, $4, $4)`,
            [orderId, auction.product_id, auction.quantity, winningPrice]
        );
        
        console.log(`[finalizeAuction] Order items created`);
        
        await client.query("COMMIT");
        
        console.log(`[finalizeAuction] Transaction committed successfully`);
        
        // Kirim notifikasi Order Approved ke Seller (async, tidak perlu await)
        setImmediate(async () => {
            try {
                const sellerRes = await pool.query(`SELECT user_id FROM store WHERE store_id = $1`, [auction.store_id]);
                const sellerId = sellerRes.rows[0]?.user_id;

                if (sellerId && pushService) {
                    pushService.sendOrderNotification(sellerId, orderId, 'approved', buyerInfo.store_name);
                }
            } catch (notifError) {
                console.error('Error sending notification:', notifError);
            }
        });
        
        if (shouldBroadcast){
          this.io.to(`auction:${auctionId}`).emit("auction:ended", {
              auction_id: auctionId,
              status: 'ended',
              winner_id: winnerId,
              winning_price: winningPrice,
              end_time: end_time.toISOString(),
              winner_name: buyerInfo.buyer_name
          });

          this.io.emit("auction:ended_global", {
              auction_id: auctionId,
              status: 'ended'
          });
        }
        
        return { 
            success: true, 
            auction: { 
                auction_id: auctionId,
                status: 'ended', 
                winner_id: winnerId, 
                winning_price: winningPrice, 
                end_time: end_time.toISOString(), 
                winner_name: buyerInfo.buyer_name 
            },
            orderId 
        };

    } catch (error) {
        await client.query("ROLLBACK");
        console.error(`[finalizeAuction] Failed for auction ${auctionId}:`, error);
        console.error('[finalizeAuction] Error stack:', error.stack);
        throw error;
    } finally {
        client.release();
    }
  }

  //Fungsi ini akan dipanggil oleh placeBid
  sendOutbidNotification(userId, auctionId, newBid) {
    pushService.sendToUser(userId, {
        type: 'auction',
        title: 'Anda telah di-outbid!',
        body: `Penawaran baru sebesar Rp ${newBid.toLocaleString('id-ID')} masuk di lelang Anda.`,
        data: { auctionId, url: `/app/auction/${auctionId}` },
        tag: `auction-outbid-${auctionId}`,
    }, 'auction');
  }

  sendWinNotification(userId, auctionId) {
    pushService.sendToUser(userId, {
        type: 'auction',
        title: 'Selamat! Anda Memenangkan Lelang!',
        body: `Lelang telah berakhir dan Anda adalah pemenangnya.`,
        data: { auctionId, url: `/app/order-history` },
        tag: `auction-win-${auctionId}`,
    }, 'auction');
  }

  setIo(io) {
      this.io = io;
  }

  async getHighestBid(auctionId, storeId) {
    const query = `
        SELECT ab.bidder_id, ab.bid_amount 
        FROM auction_bids ab
        JOIN auctions a ON ab.auction_id = a.auction_id
        JOIN product p ON a.product_id = p.product_id
        WHERE a.auction_id = $1 AND p.store_id = $2
        ORDER BY ab.bid_amount DESC
        LIMIT 1
    `;
    const result = await pool.query(query, [auctionId, storeId]);
    return result.rows[0];
  }

  async getAuctionDetail(auctionId) {
    const query = `
        SELECT 
            a.auction_id,
            a.status,
            a.current_price,
            a.start_time,
            a.end_time,
            p.product_name,
            p.main_image_path,
            s.store_name
        FROM auctions a
        JOIN product p ON a.product_id = p.product_id
        JOIN store s ON p.store_id = s.store_id
        WHERE a.auction_id = $1
    `;
    const result = await pool.query(query, [auctionId]);
    return result.rows[0];
  }

    async startScheduledMonitor() {
    // Jalankan setiap 1 menit
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
        }
        this.monitorInterval = setInterval(() => this.checkUpcomingAuctions(), 60000); 
        console.log("Auction Monitor started, checking every 60 seconds.");
        this.checkUpcomingAuctions(); // Jalankan sekali saat startup
    }

    /**
    * Mencari lelang yang statusnya 'scheduled' dan sudah waktunya 'active'.
    */
    async checkUpcomingAuctions() {
        try {
            const now = new Date().toISOString();
            
            // Cari lelang yang start_time sudah lewat/saat ini, dan status masih 'scheduled'
            const query = `
                SELECT a.auction_id
                FROM auctions a
                WHERE a.status = 'scheduled'
                AND a.start_time <= $1
                ORDER BY a.start_time ASC
            `;
            const result = await pool.query(query, [now]);

            if (result.rows.length === 0) return;

            console.log(`[MONITOR] Found ${result.rows.length} auctions ready to start.`);

            // Aktifkan lelang satu per satu
            for (const row of result.rows) {
                await this.activateAuction(row.auction_id);
            }

        } catch (error) {
            console.error("Error in scheduled auction monitor:", error);
        }
    }

    /**
     * Mengubah status lelang dari 'scheduled' menjadi 'active'.
     */
    async activateAuction(auctionId) {
        const client = await pool.connect();
        try {
            await client.query("BEGIN");

            // 1. Update status
            const updateRes = await client.query(
                `UPDATE auctions 
                SET status = 'active'
                WHERE auction_id = $1 AND status = 'scheduled'
                RETURNING auction_id`,
                [auctionId]
            );

            if (updateRes.rowCount > 0) {
                // 2. Broadcast perubahan status ke semua client (untuk AuctionList Page)
                this.io.to(`auction:${auctionId}`).emit("auction:status_update", {
                    auction_id: auctionId,
                    status: 'active',
                    bid_count: 0
                });
                this.io.emit("auction:status_update", {
                    auction_id: auctionId,
                    status: 'active'
                });
                console.log(`Auction ${auctionId} successfully set to ACTIVE.`);
            }

            await client.query("COMMIT");

        } catch (error) {
            await client.query("ROLLBACK");
            console.error(`Failed to activate auction ${auctionId}:`, error);
        } finally {
            client.release();
        }
    }
}

module.exports = new AuctionService();