const pool = require("../config/database");
const pushService = require("./pushNotification");
const { checkSocketFeatureAccess } = require("../middleware/auth");
const { escape } = require("html-escaper");

class ChatService {
  constructor(io, socketHandler = null) {
    this.io = io;
    this.socketHandler = socketHandler; // Reference to ChatSocketHandler for checking online status
    this.typingUsers = new Map();
  }

  // Sanitize
  sanitizeContent(content) {
    if (typeof content !== "string") return "";
    return content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;");
  }

  // Get or create a chat room
  async getOrCreateRoom(storeId, buyerId) {
    try {
      // Check if room exists
      let result = await pool.query(
        `SELECT * FROM chat_room WHERE store_id = $1 AND buyer_id = $2`,
        [storeId, buyerId]
      );

      if (result.rows.length === 0) {
        // Create new room
        result = await pool.query(
          `INSERT INTO chat_room (store_id, buyer_id, created_at, updated_at)
           VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING *`,
          [storeId, buyerId]
        );
      }

      return result.rows[0];
    } catch (error) {
      console.error("Error getting/creating chat room:", error);
      throw error;
    }
  }

  // Get chat rooms
  async getChatRooms(userId, role, page = 1, limit = 20) {
    try {
      const offset = (page - 1) * limit;
      let query, countQuery, params;

      if (role === "BUYER") {
        query = `
          SELECT 
            cr.store_id,
            cr.buyer_id,
            cr.last_message_at,
            s.store_name,
            s.store_logo_path,
            (SELECT content FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             ORDER BY created_at DESC LIMIT 1) as last_message,
            (SELECT message_type FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             ORDER BY created_at DESC LIMIT 1) as last_message_type,
            (SELECT COUNT(*) FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             AND cm.is_read = FALSE AND cm.sender_id != $1) as unread_count
          FROM chat_room cr
          JOIN store s ON cr.store_id = s.store_id
          WHERE cr.buyer_id = $1
          ORDER BY cr.last_message_at DESC NULLS LAST
          LIMIT $2 OFFSET $3
        `;
        countQuery = `SELECT COUNT(*) FROM chat_room WHERE buyer_id = $1`;
        params = [userId, limit, offset];
      } else if (role === "SELLER") {
        const storeResult = await pool.query(
          `SELECT store_id FROM store WHERE user_id = $1`,
          [userId]
        );

        if (storeResult.rows.length === 0) {
          return { rooms: [], total: 0, page, limit };
        }

        const storeId = storeResult.rows[0].store_id;

        query = `
          SELECT 
            cr.store_id,
            cr.buyer_id,
            cr.last_message_at,
            u.name as buyer_name,
            (SELECT content FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             ORDER BY created_at DESC LIMIT 1) as last_message,
            (SELECT message_type FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             ORDER BY created_at DESC LIMIT 1) as last_message_type,
            (SELECT COUNT(*) FROM chat_messages cm 
             WHERE cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id 
             AND cm.is_read = FALSE AND cm.sender_id != $2) as unread_count
          FROM chat_room cr
          JOIN users u ON cr.buyer_id = u.user_id
          WHERE cr.store_id = $1
          ORDER BY cr.last_message_at DESC NULLS LAST
          LIMIT $3 OFFSET $4
        `;
        countQuery = `SELECT COUNT(*) FROM chat_room WHERE store_id = $1`;
        params = [storeId, userId, limit, offset];
      } else {
        return { rooms: [], total: 0, page, limit };
      }

      const [roomsResult, countResult] = await Promise.all([
        pool.query(query, params),
        pool.query(countQuery, [params[0]]),
      ]);

      return {
        rooms: roomsResult.rows.map((room) => ({
          ...room,
          unread_count: parseInt(room.unread_count) || 0,
        })),
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
      };
    } catch (error) {
      console.error("Error getting chat rooms:", error);
      throw error;
    }
  }

  // Get messages for a specific chat room
  async getMessages(storeId, buyerId, cursor = null, limit = 50) {
    try {
      let query, params;

      if (cursor) {
        query = `
          SELECT 
            cm.message_id,
            cm.store_id,
            cm.buyer_id,
            cm.sender_id,
            cm.sender_type,
            cm.message_type,
            cm.content,
            cm.product_id,
            cm.is_read,
            cm.created_at,
            u.name as sender_name,
            p.product_name,
            p.main_image_path as product_image,
            p.price as product_price
          FROM chat_messages cm
          JOIN users u ON cm.sender_id = u.user_id
          LEFT JOIN product p ON cm.product_id = p.product_id
          WHERE cm.store_id = $1 AND cm.buyer_id = $2 AND cm.message_id < $3
          ORDER BY cm.created_at DESC
          LIMIT $4
        `;
        params = [storeId, buyerId, cursor, limit];
      } else {
        query = `
          SELECT 
            cm.message_id,
            cm.store_id,
            cm.buyer_id,
            cm.sender_id,
            cm.sender_type,
            cm.message_type,
            cm.content,
            cm.product_id,
            cm.is_read,
            cm.created_at,
            u.name as sender_name,
            p.product_name,
            p.main_image_path as product_image,
            p.price as product_price
          FROM chat_messages cm
          JOIN users u ON cm.sender_id = u.user_id
          LEFT JOIN product p ON cm.product_id = p.product_id
          WHERE cm.store_id = $1 AND cm.buyer_id = $2
          ORDER BY cm.created_at DESC
          LIMIT $3
        `;
        params = [storeId, buyerId, limit];
      }

      const result = await pool.query(query, params);
      const messages = result.rows.reverse();

      return {
        messages,
        nextCursor:
          result.rows.length > 0
            ? result.rows[result.rows.length - 1].message_id
            : null,
        hasMore: result.rows.length === limit,
      };
    } catch (error) {
      console.error("Error getting messages:", error);
      throw error;
    }
  }
  // Send a message
  async sendMessage(
    storeId,
    buyerId,
    senderId,
    senderType,
    messageType,
    content,
    productId = null
  ) {
    try {
      const access = await checkSocketFeatureAccess(senderId, "chat_enabled");
      if (!access.allowed) {
        return {
          success: false,
          error: access.reason,
          isFeatureDisabled: true,
        };
      }
      const sanitizedContent =
        messageType === "text" ? this.sanitizeContent(content) : content;

      // Determine recipient user ID based on sender type
      let recipientId;
      if (senderType === "BUYER") {
        // If sender is buyer, recipient is the store owner (seller)
        const storeOwnerResult = await pool.query(
          `SELECT user_id FROM store WHERE store_id = $1`,
          [storeId]
        );
        recipientId = storeOwnerResult.rows[0]?.user_id;
      } else {
        // If sender is seller, recipient is the buyer
        recipientId = buyerId;
      } // Check if recipient is ONLINE (logged in, has active socket connection)
      const isRecipientOnline =
        recipientId && this.socketHandler
          ? this.socketHandler.isUserOnline(recipientId)
          : false;

      console.log(
        `[Send Message] Sender: ${senderId}, Recipient: ${recipientId}, Online: ${isRecipientOnline}`
      );

      const result = await pool.query(
        `INSERT INTO chat_messages 
         (store_id, buyer_id, sender_id, sender_type, message_type, content, product_id, is_delivered, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
         RETURNING *`,
        [
          storeId,
          buyerId,
          senderId,
          senderType,
          messageType,
          sanitizedContent,
          productId,
          isRecipientOnline, // Set is_delivered based on recipient online status
        ]
      );

      const message = result.rows[0];

      await pool.query(
        `UPDATE chat_room 
         SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $1 AND buyer_id = $2`,
        [storeId, buyerId]
      );

      const [senderResult, productResult] = await Promise.all([
        pool.query(`SELECT name FROM users WHERE user_id = $1`, [senderId]),
        productId
          ? pool.query(
              `SELECT product_name, main_image_path, price FROM product WHERE product_id = $1`,
              [productId]
            )
          : Promise.resolve({ rows: [] }),
      ]);

      const fullMessage = {
        ...message,
        sender_name: senderResult.rows[0]?.name,
        product_name: productResult.rows[0]?.product_name,
        product_image: productResult.rows[0]?.main_image_path,
        product_price: productResult.rows[0]?.price,
      };

      await this.sendPushNotification(storeId, buyerId, senderId, fullMessage);

      return { success: true, message: fullMessage };
    } catch (error) {
      console.error("Error sending message:", error);
      throw error;
    }
  }

  // Send push notification
  async sendPushNotification(storeId, buyerId, senderId, message) {
    try {
      // Determine recipient
      const storeResult = await pool.query(
        `SELECT user_id FROM store WHERE store_id = $1`,
        [storeId]
      );

      if (storeResult.rows.length === 0) return;

      const sellerId = storeResult.rows[0].user_id;
      const recipientId = senderId === buyerId ? sellerId : buyerId;

      const senderResult = await pool.query(
        `SELECT name FROM users WHERE user_id = $1`,
        [senderId]
      );

      const senderName = senderResult.rows[0]?.name || "Pengguna";
      let messagePreview = message.content;

      if (message.message_type === "image") {
        messagePreview = "📷 Mengirim gambar";
      } else if (message.message_type === "item_preview") {
        messagePreview = `🛒 ${message.product_name || "Mengirim produk"}`;
      }

      await pushService.sendChatNotification(
        recipientId,
        senderName,
        messagePreview,
        {
          storeId,
          buyerId,
        }
      );
    } catch (error) {
      console.error("Error sending push notification:", error);
    }
  }

  // Mark messages as read
  async markAsRead(storeId, buyerId, readerId) {
    try {
      const result = await pool.query(
        `UPDATE chat_messages 
         SET is_read = TRUE, is_delivered = TRUE
         WHERE store_id = $1 
           AND buyer_id = $2 
           AND is_read = FALSE 
           AND sender_id != $3
         RETURNING message_id`,
        [storeId, buyerId, readerId]
      );

      return result.rows.map((row) => row.message_id);
    } catch (error) {
      console.error("Error marking messages as read:", error);
      return [];
    }
  }

  // Get room key
  getRoomKey(storeId, buyerId) {
    return `chat:${storeId}:${buyerId}`;
  }

  // Handle typing
  setTyping(storeId, buyerId, userId, isTyping) {
    const roomKey = this.getRoomKey(storeId, buyerId);

    if (isTyping) {
      this.typingUsers.set(`${roomKey}:${userId}`, {
        userId,
        timestamp: Date.now(),
      });
    } else {
      this.typingUsers.delete(`${roomKey}:${userId}`);
    }
  }

  // Get typing users for a room
  getTypingUsers(storeId, buyerId) {
    const roomKey = this.getRoomKey(storeId, buyerId);
    const now = Date.now();
    const typingUsers = [];

    for (const [key, value] of this.typingUsers.entries()) {
      if (key.startsWith(roomKey)) {
        if (now - value.timestamp > 5000) {
          this.typingUsers.delete(key);
        } else {
          typingUsers.push(value.userId);
        }
      }
    }

    return typingUsers;
  }

  // Get chat room info
  async getRoomInfo(storeId, buyerId, userId, role) {
    try {
      const room = await pool.query(
        `SELECT * FROM chat_room WHERE store_id = $1 AND buyer_id = $2`,
        [storeId, buyerId]
      );

      if (room.rows.length === 0) {
        return null;
      }

      let partnerInfo;
      if (role === "BUYER") {
        const storeInfo = await pool.query(
          `SELECT store_id, store_name, store_logo_path FROM store WHERE store_id = $1`,
          [storeId]
        );
        partnerInfo = storeInfo.rows[0];
      } else {
        const buyerInfo = await pool.query(
          `SELECT user_id, name FROM users WHERE user_id = $1`,
          [buyerId]
        );
        partnerInfo = buyerInfo.rows[0];
      }

      return {
        ...room.rows[0],
        partner: partnerInfo,
      };
    } catch (error) {
      console.error("Error getting room info:", error);
      throw error;
    }
  }

  // Search products for item preview
  async searchProducts(storeId, query, limit = 10) {
    try {
      const result = await pool.query(
        `SELECT product_id, product_name, main_image_path, price, stock
         FROM product
         WHERE store_id = $1 
         AND product_name ILIKE $2
         AND deleted_at IS NULL
         AND stock > 0
         LIMIT $3`,
        [storeId, `%${query}%`, limit]
      );

      return result.rows;
    } catch (error) {
      console.error("Error searching products:", error);
      throw error;
    }
  }

  // Get total unread message
  async getTotalUnreadCount(userId, role) {
    try {
      let query, params;

      if (role === "BUYER") {
        query = `
          SELECT COALESCE(SUM(unread), 0) as total_unread
          FROM (
            SELECT COUNT(*) as unread
            FROM chat_messages cm
            JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
            WHERE cr.buyer_id = $1
              AND cm.sender_id != $1
              AND cm.is_read = FALSE
          ) sub
        `;
        params = [userId];
      } else {
        const storeResult = await pool.query(
          `SELECT store_id FROM store WHERE user_id = $1`,
          [userId]
        );

        if (storeResult.rows.length === 0) {
          return 0;
        }

        const storeId = storeResult.rows[0].store_id;
        query = `
          SELECT COALESCE(SUM(unread), 0) as total_unread
          FROM (
            SELECT COUNT(*) as unread
            FROM chat_messages cm
            JOIN chat_room cr ON cm.store_id = cr.store_id AND cm.buyer_id = cr.buyer_id
            WHERE cr.store_id = $1
              AND cm.sender_id != $2
              AND cm.is_read = FALSE
          ) sub
        `;
        params = [storeId, userId];
      }

      const result = await pool.query(query, params);
      return parseInt(result.rows[0]?.total_unread || 0);
    } catch (error) {
      console.error("Error getting total unread count:", error);
      return 0;
    }
  }
  /**
   * Check if user is in a specific room (online)
   */
  isUserInRoom(roomKey, userId) {
    if (!this.io || !this.io.sockets || !this.io.sockets.adapter) {
      console.log(`[isUserInRoom] No io/sockets/adapter available`);
      return false;
    }

    const room = this.io.sockets.adapter.rooms.get(roomKey);
    if (!room) {
      console.log(`[isUserInRoom] Room ${roomKey} not found`);
      return false;
    }

    console.log(`[isUserInRoom] Checking room ${roomKey} for user ${userId}`);
    console.log(`[isUserInRoom] Room has ${room.size} socket(s)`);

    for (const socketId of room) {
      const socket = this.io.sockets.sockets.get(socketId);
      console.log(
        `[isUserInRoom] Socket ${socketId}: userId=${socket?.userId}, user.userId=${socket?.user?.userId}`
      );

      if (
        socket &&
        (socket.userId === userId || socket.user?.userId === userId)
      ) {
        console.log(`[isUserInRoom] User ${userId} found in room ${roomKey}`);
        return true;
      }
    }

    console.log(`[isUserInRoom] User ${userId} NOT found in room ${roomKey}`);
    return false;
  }

  async markAsDelivered(storeId, buyerId, userId) {
    try {
      const result = await pool.query(
        `UPDATE chat_messages 
         SET is_delivered = TRUE
         WHERE store_id = $1 
           AND buyer_id = $2 
           AND is_delivered = FALSE
           AND sender_id != $3
         RETURNING message_id`,
        [storeId, buyerId, userId]
      );

      return result.rows.map((row) => row.message_id);
    } catch (error) {
      console.error("Error marking messages as delivered:", error);
      return [];
    }
  }
}

module.exports = ChatService;
