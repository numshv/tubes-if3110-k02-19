const pool = require("../config/database");
const { webpush, pushEnabled } = require("../config/webpush");

class PushNotificationService {
  // Send push notification to a specific user
  async sendToUser(userId, payload, type = "chat") {
    if (!pushEnabled || !webpush) {
      console.log("Push notifications disabled, skipping notification");
      return { success: false, reason: "Push notifications not configured" };
    }

    try {
      const prefResult = await pool.query(
        `SELECT chat_enabled, auction_enabled, order_enabled 
         FROM push_preferences WHERE user_id = $1`,
        [userId]
      );

      let preferences = {
        chat_enabled: true,
        auction_enabled: true,
        order_enabled: true,
      };

      if (prefResult.rows.length > 0) {
        preferences = prefResult.rows[0];
      }

      const typeKey = `${type}_enabled`;
      if (!preferences[typeKey]) {
        console.log(
          `Push notification for ${type} disabled for user ${userId}`
        );
        return {
          success: false,
          reason: "User has disabled this notification type",
        };
      }

      const subResult = await pool.query(
        `SELECT endpoint, p256dh_key, auth_key 
         FROM push_subscriptions WHERE user_id = $1`,
        [userId]
      );

      if (subResult.rows.length === 0) {
        console.log(`No push subscriptions found for user ${userId}`);
        return { success: false, reason: "No subscription found" };
      }

      const results = await Promise.allSettled(
        subResult.rows.map(async (sub) => {
          const pushSubscription = {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh_key,
              auth: sub.auth_key,
            },
          };
          try {
            await webpush.sendNotification(
              pushSubscription,
              JSON.stringify(payload),
              {
                TTL: 86400, // 24 hours
                urgency: "high",
              }
            );
            return { success: true };
          } catch (error) {
            if (error.statusCode === 410 || error.statusCode === 404) {
              await pool.query(
                `DELETE FROM push_subscriptions WHERE endpoint = $1`,
                [sub.endpoint]
              );
              console.log(`Removed invalid subscription for user ${userId}`);
            }
            throw error;
          }
        })
      );

      const successCount = results.filter(
        (r) => r.status === "fulfilled"
      ).length;
      return { success: successCount > 0, sentCount: successCount };
    } catch (error) {
      console.error("Push notification error:", error);
      return { success: false, error: error.message };
    }
  }
  // Send chat notification
  async sendChatNotification(recipientId, senderName, message, chatRoomData) {
    const payload = {
      type: "chat",
      title: `Pesan baru dari ${senderName}`,
      body: message.length > 50 ? message.substring(0, 50) + "..." : message,
      data: {
        type: "chat",
        storeId: chatRoomData.storeId,
        buyerId: chatRoomData.buyerId,
        url: `/app/chat?store=${chatRoomData.storeId}&buyer=${chatRoomData.buyerId}`,
      },
      icon: "/assets/icons/chat-icon.png",
      badge: "/assets/icons/badge.png",
      tag: `chat-${chatRoomData.storeId}-${chatRoomData.buyerId}`,
    };

    return this.sendToUser(recipientId, payload, "chat");
  }

  // Send order notification
  async sendOrderNotification(userId, orderId, status, storeName = "") {
    const statusMessages = {
      approved: "Pesanan Anda telah disetujui",
      rejected: "Pesanan Anda ditolak",
      on_delivery: "Pesanan Anda sedang dalam pengiriman",
      received: "Pesanan telah diterima",
    };

    const payload = {
      type: "order",
      title: "Update Pesanan",
      body:
        statusMessages[status] || `Status pesanan berubah menjadi ${status}`,
      data: {
        orderId: orderId,
        status: status,
        url: `/order-history?order=${orderId}`,
      },
      icon: "/assets/icons/order-icon.png",
      badge: "/assets/icons/badge.png",
      tag: `order-${orderId}`,
    };

    return this.sendToUser(userId, payload, "order");
  }

  // Subscribe user to push notifications
  async subscribe(userId, subscription) {
    try {
      await pool.query(
        `INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, endpoint) 
         DO UPDATE SET p256dh_key = $3, auth_key = $4`,
        [
          userId,
          subscription.endpoint,
          subscription.keys.p256dh,
          subscription.keys.auth,
        ]
      );

      await pool.query(
        `INSERT INTO push_preferences (user_id)
         VALUES ($1)
         ON CONFLICT (user_id) DO NOTHING`,
        [userId]
      );

      return { success: true };
    } catch (error) {
      console.error("Push subscribe error:", error);
      return { success: false, error: error.message };
    }
  }

  async unsubscribe(userId, endpoint) {
    try {
      await pool.query(
        `DELETE FROM push_subscriptions 
         WHERE user_id = $1 AND endpoint = $2`,
        [userId, endpoint]
      );
      return { success: true };
    } catch (error) {
      console.error("Push unsubscribe error:", error);
      return { success: false, error: error.message };
    }
  }

  // Update push preferences
  async updatePreferences(userId, preferences) {
    try {
      await pool.query(
        `INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id) 
         DO UPDATE SET 
           chat_enabled = $2, 
           auction_enabled = $3, 
           order_enabled = $4,
           updated_at = CURRENT_TIMESTAMP`,
        [
          userId,
          preferences.chatEnabled ?? true,
          preferences.auctionEnabled ?? true,
          preferences.orderEnabled ?? true,
        ]
      );
      return { success: true };
    } catch (error) {
      console.error("Push preferences update error:", error);
      return { success: false, error: error.message };
    }
  }

  // Get push preferences
  async getPreferences(userId) {
    try {
      const result = await pool.query(
        `SELECT chat_enabled, auction_enabled, order_enabled 
         FROM push_preferences WHERE user_id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        return {
          chat_notifications: true,
          email_notifications: false,
          chatEnabled: true,
          auctionEnabled: true,
          orderEnabled: true,
        };
      }

      const prefs = result.rows[0];
      return {
        chat_notifications: prefs.chat_enabled,
        email_notifications: false,
        chatEnabled: prefs.chat_enabled,
        auctionEnabled: prefs.auction_enabled,
        orderEnabled: prefs.order_enabled,
      };
    } catch (error) {
      console.error("Get push preferences error:", error);
      throw error;
    }
  }

  async sendPaymentNotification(userId, status, orderId) {
    let title = "Status Pembayaran";
    let body = "";

    if (status === "success" || status === "settlement") {
      title = "Pembayaran Berhasil!";
      body = "Saldo anda berhasil ditambahkan!";
    } else if (status === "expire") {
      title = "Pembayaran Kadaluarsa";
      body = "Batas waktu pembayaran telah habis.";
    } else if (status === "deny" || status === "cancel") {
      title = "Pembayaran Gagal";
      body = "Pembayaran Anda gagal.";
    }

    const payload = {
      type: "order",
      title: title,
      body: body,
      data: {
        url: `/`,
      },
      tag: `payment-${orderId}`,
    };

    return this.sendToUser(userId, payload, "order");
  }

  async sendNewOrderToSeller(storeOwnerId, buyerName, orderId) {
    const payload = {
      type: "order",
      title: "Pesanan Baru Masuk!",
      body: `${buyerName} baru saja membuat pesanan baru #${orderId}. Segera proses!`,
      data: {
        url: `/orders`,
      },
      tag: `new-order-${orderId}`,
    };

    return this.sendToUser(storeOwnerId, payload, "order");
  }
}

module.exports = new PushNotificationService();
