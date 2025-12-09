const ChatService = require("../services/chatService");
const { checkSocketFeatureAccess } = require("../middleware/auth");
const pool = require("../config/database");
const path = require("path");
const fs = require("fs");

class ChatSocketHandler {
  constructor(io) {
    this.io = io;
    this.chatService = new ChatService(io, this); // Pass 'this' reference to chatService
    this.userSockets = new Map();
  }
  initialize() {
    this.io.on("connection", (socket) => {
      console.log(
        `User connected: ${socket.user.userId} (${socket.user.role})`
      );

      const isFirstConnection = !this.userSockets.has(socket.user.userId);
      this.addUserSocket(socket.user.userId, socket.id);

      if (isFirstConnection) {
        this.markUserMessagesAsDelivered(socket.user.userId);
      }

      this.setupEventHandlers(socket);

      socket.on("disconnect", () => {
        console.log(`User disconnected: ${socket.user.userId}`);
        this.removeUserSocket(socket.user.userId, socket.id);
      });
      socket.broadcast.emit("user:online", { userId: socket.user.userId });

      socket.on("disconnect", () => {
        this.removeUserSocket(socket.user.userId, socket.id);

        if (!this.isUserOnline(socket.user.userId)) {
          socket.broadcast.emit("user:offline", { userId: socket.user.userId });
        }
      });

      socket.on("user:check_status", ({ userId }) => {
        const isOnline = this.isUserOnline(userId);
        socket.emit("user:status", { userId, isOnline });
      });
    });
  }

  // Add user socket to tracking
  addUserSocket(userId, socketId) {
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId).add(socketId);
  }

  // Remove user socket from tracking
  removeUserSocket(userId, socketId) {
    if (this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(socketId);
      if (this.userSockets.get(userId).size === 0) {
        this.userSockets.delete(userId);
      }
    }
  }

  // Set up event handlers for a socket
  setupEventHandlers(socket) {
    // Join a chat room
    socket.on("chat:join", async (data) => {
      await this.handleJoinRoom(socket, data);
    });

    // Leave a chat room
    socket.on("chat:leave", async (data) => {
      await this.handleLeaveRoom(socket, data);
    });

    // Send a message
    socket.on("chat:message", async (data) => {
      await this.handleSendMessage(socket, data);
    });

    // Typing indicator
    socket.on("chat:typing", async (data) => {
      await this.handleTyping(socket, data);
    });

    // Stop typing
    socket.on("chat:stop_typing", async (data) => {
      await this.handleStopTyping(socket, data);
    });

    // Mark messages as read
    socket.on("chat:read", async (data) => {
      await this.handleMarkAsRead(socket, data);
    });

    // Get chat rooms
    socket.on("chat:get_rooms", async (data) => {
      await this.handleGetRooms(socket, data);
    });

    // Get messages
    socket.on("chat:get_messages", async (data) => {
      await this.handleGetMessages(socket, data);
    });

    // Search products for item preview
    socket.on("chat:search_products", async (data) => {
      await this.handleSearchProducts(socket, data);
    });

    // Start a new chat
    socket.on("chat:start", async (data) => {
      await this.handleStartChat(socket, data);
    });
  }

  // Handle joining a chat room
  async handleJoinRoom(socket, { storeId, buyerId }) {
    try {
      const hasAccess = await this.verifyRoomAccess(
        socket.user,
        storeId,
        buyerId
      );
      if (!hasAccess) {
        socket.emit("chat:error", {
          message: "Anda tidak memiliki akses ke chat ini",
        });
        return;
      }

      const access = await checkSocketFeatureAccess(
        socket.user.userId,
        "chat_enabled"
      );
      if (!access.allowed) {
        socket.emit("chat:feature_disabled", {
          message: access.reason,
          isGlobal: access.isGlobal,
        });
        return;
      }
      const roomKey = this.chatService.getRoomKey(storeId, buyerId);
      socket.join(roomKey);

      socket.userId = socket.user.userId;

      const roomInfo = await this.chatService.getRoomInfo(
        storeId,
        buyerId,
        socket.user.userId,
        socket.user.role
      );

      socket.emit("chat:joined", {
        roomKey,
        roomInfo,
      });

      socket.to(roomKey).emit("chat:user_joined", {
        userId: socket.user.userId,
        name: socket.user.name,
      });

      // Mark undelivered messages as delivered (user is now online)
      const deliveredMessageIds = await this.chatService.markAsDelivered(
        storeId,
        buyerId,
        socket.user.userId
      );

      if (deliveredMessageIds.length > 0) {
        this.io.to(roomKey).emit("chat:messages_delivered", {
          messageIds: deliveredMessageIds,
          storeId,
          buyerId,
        });
      }

      console.log(`User ${socket.user.userId} joined room ${roomKey}`);
    } catch (error) {
      console.error("Error joining room:", error);
      socket.emit("chat:error", { message: "Gagal bergabung ke chat" });
    }
  }

  // Handle leaving a chat room
  async handleLeaveRoom(socket, { storeId, buyerId }) {
    const roomKey = this.chatService.getRoomKey(storeId, buyerId);
    socket.leave(roomKey);

    this.chatService.setTyping(storeId, buyerId, socket.user.userId, false);

    socket.to(roomKey).emit("chat:user_left", {
      userId: socket.user.userId,
    });

    console.log(`User ${socket.user.userId} left room ${roomKey}`);
  }

  // Handle sending a message
  async handleSendMessage(
    socket,
    { storeId, buyerId, messageType, content, productId }
  ) {
    try {
      const hasAccess = await this.verifyRoomAccess(
        socket.user,
        storeId,
        buyerId
      );
      if (!hasAccess) {
        socket.emit("chat:error", {
          message: "Anda tidak memiliki akses ke chat ini",
        });
        return;
      }

      if (!content && messageType !== "item_preview") {
        socket.emit("chat:error", { message: "Pesan tidak boleh kosong" });
        return;
      }

      if (messageType === "item_preview" && !productId) {
        socket.emit("chat:error", {
          message: "Product ID diperlukan untuk item preview",
        });
        return;
      }

      const senderType = socket.user.role === "BUYER" ? "BUYER" : "STORE";

      const result = await this.chatService.sendMessage(
        storeId,
        buyerId,
        socket.user.userId,
        senderType,
        messageType,
        content,
        productId
      );

      if (!result.success) {
        if (result.isFeatureDisabled) {
          socket.emit("chat:feature_disabled", {
            message: result.error,
          });
        } else {
          socket.emit("chat:error", { message: result.error });
        }
        return;
      }
      this.chatService.setTyping(storeId, buyerId, socket.user.userId, false);

      const roomKey = this.chatService.getRoomKey(storeId, buyerId);
      this.io.to(roomKey).emit("chat:new_message", result.message);

      if (result.message.is_delivered) {
        this.io.to(roomKey).emit("chat:messages_delivered", {
          messageIds: [result.message.message_id],
          storeId,
          buyerId,
        });
      }

      this.emitToUser(buyerId, "chat:room_updated", {
        storeId,
        buyerId,
        lastMessage: result.message,
      });

      const storeResult = await pool.query(
        `SELECT user_id FROM store WHERE store_id = $1`,
        [storeId]
      );
      if (storeResult.rows.length > 0) {
        this.emitToUser(storeResult.rows[0].user_id, "chat:room_updated", {
          storeId,
          buyerId,
          lastMessage: result.message,
        });
      }

      const recipientId =
        senderType === "BUYER"
          ? storeResult.rows.length > 0
            ? storeResult.rows[0].user_id
            : null
          : buyerId;

      if (recipientId) {
        const unreadCount = await this.chatService.getTotalUnreadCount(
          recipientId,
          senderType === "BUYER" ? "SELLER" : "BUYER"
        );
        this.emitToUser(recipientId, "chat:unread_count", {
          count: unreadCount,
        });
      }

      console.log(
        `Message sent in room ${roomKey} by user ${socket.user.userId}`
      );
    } catch (error) {
      console.error("Error sending message:", error);
      socket.emit("chat:error", { message: "Gagal mengirim pesan" });
    }
  }

  // Handle typing indicator
  async handleTyping(socket, { storeId, buyerId }) {
    try {
      const roomKey = this.chatService.getRoomKey(storeId, buyerId);
      this.chatService.setTyping(storeId, buyerId, socket.user.userId, true);

      socket.to(roomKey).emit("chat:typing", {
        userId: socket.user.userId,
        name: socket.user.name,
      });
    } catch (error) {
      console.error("Error handling typing:", error);
    }
  }

  // Handle stop typing
  async handleStopTyping(socket, { storeId, buyerId }) {
    try {
      const roomKey = this.chatService.getRoomKey(storeId, buyerId);
      this.chatService.setTyping(storeId, buyerId, socket.user.userId, false);

      socket.to(roomKey).emit("chat:stop_typing", {
        userId: socket.user.userId,
      });
    } catch (error) {
      console.error("Error handling stop typing:", error);
    }
  }

  // Handle marking messages as read
  async handleMarkAsRead(socket, { storeId, buyerId }) {
    try {
      await this.chatService.markAsRead(storeId, buyerId, socket.user.userId);

      const roomKey = this.chatService.getRoomKey(storeId, buyerId);

      this.io.to(roomKey).emit("chat:messages_read", {
        readerId: socket.user.userId,
        storeId,
        buyerId,
      });

      console.log(
        `Messages marked as read by user ${socket.user.userId} in room ${roomKey}`
      );
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  }

  // Handle getting chat rooms
  async handleGetRooms(socket, { page = 1, limit = 20 }) {
    try {
      const access = await checkSocketFeatureAccess(
        socket.user.userId,
        "chat_enabled"
      );
      if (!access.allowed) {
        socket.emit("chat:feature_disabled", {
          message: access.reason,
          isGlobal: access.isGlobal,
        });
        return;
      }

      const result = await this.chatService.getChatRooms(
        socket.user.userId,
        socket.user.role,
        page,
        limit
      );

      socket.emit("chat:rooms", result);
    } catch (error) {
      console.error("Error getting rooms:", error);
      socket.emit("chat:error", { message: "Gagal memuat daftar chat" });
    }
  }

  // Handle getting messages
  async handleGetMessages(
    socket,
    { storeId, buyerId, cursor = null, limit = 50 }
  ) {
    try {
      const hasAccess = await this.verifyRoomAccess(
        socket.user,
        storeId,
        buyerId
      );
      if (!hasAccess) {
        socket.emit("chat:error", {
          message: "Anda tidak memiliki akses ke chat ini",
        });
        return;
      }

      const result = await this.chatService.getMessages(
        storeId,
        buyerId,
        cursor,
        limit
      );
      socket.emit("chat:messages", result);
    } catch (error) {
      console.error("Error getting messages:", error);
      socket.emit("chat:error", { message: "Gagal memuat pesan" });
    }
  }

  // Handle searching products for item preview
  async handleSearchProducts(socket, { storeId, query }) {
    try {
      const products = await this.chatService.searchProducts(storeId, query);
      socket.emit("chat:products", products);
    } catch (error) {
      console.error("Error searching products:", error);
      socket.emit("chat:error", { message: "Gagal mencari produk" });
    }
  }

  // Handle starting a new chat
  async handleStartChat(socket, { storeId }) {
    try {
      if (socket.user.role !== "BUYER") {
        socket.emit("chat:error", {
          message: "Hanya buyer yang dapat memulai chat baru",
        });
        return;
      }

      const access = await checkSocketFeatureAccess(
        socket.user.userId,
        "chat_enabled"
      );
      if (!access.allowed) {
        socket.emit("chat:feature_disabled", {
          message: access.reason,
          isGlobal: access.isGlobal,
        });
        return;
      }

      const room = await this.chatService.getOrCreateRoom(
        storeId,
        socket.user.userId
      );

      const roomInfo = await this.chatService.getRoomInfo(
        storeId,
        socket.user.userId,
        socket.user.userId,
        socket.user.role
      );

      socket.emit("chat:started", {
        storeId,
        buyerId: socket.user.userId,
        roomInfo,
      });
    } catch (error) {
      console.error("Error starting chat:", error);
      socket.emit("chat:error", { message: "Gagal memulai chat" });
    }
  }

  async verifyRoomAccess(user, storeId, buyerId) {
    if (user.role === "BUYER") {
      return user.userId === buyerId;
    } else if (user.role === "SELLER") {
      return user.storeId === storeId;
    }
    return false;
  }

  emitToUser(userId, event, data) {
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      for (const socketId of sockets) {
        this.io.to(socketId).emit(event, data);
      }
    }
  }

  isUserOnline(userId) {
    return (
      this.userSockets.has(userId) && this.userSockets.get(userId).size > 0
    );
  }

  async markUserMessagesAsDelivered(userId) {
    try {
      console.log(
        `[User Online] Marking messages as delivered for user ${userId}`
      );
      const result = await pool.query(
        `UPDATE chat_messages 
         SET is_delivered = TRUE
         WHERE is_delivered = FALSE
           AND sender_id != $1
           AND (
             (sender_type = 'STORE' AND buyer_id = $1)
             OR (sender_type = 'BUYER' AND store_id IN (SELECT store_id FROM store WHERE user_id = $1))
           )
         RETURNING message_id, store_id, buyer_id, sender_id`,
        [userId]
      );

      if (result.rows.length > 0) {
        console.log(
          `[User Online] Marked ${result.rows.length} messages as delivered`
        );

        const roomMessages = new Map();
        for (const row of result.rows) {
          const roomKey = `chat:${row.store_id}:${row.buyer_id}`;
          if (!roomMessages.has(roomKey)) {
            roomMessages.set(roomKey, {
              storeId: row.store_id,
              buyerId: row.buyer_id,
              messageIds: [],
              senderIds: new Set(),
            });
          }
          roomMessages.get(roomKey).messageIds.push(row.message_id);
          roomMessages.get(roomKey).senderIds.add(row.sender_id);
        }

        for (const [roomKey, data] of roomMessages) {
          this.io.to(roomKey).emit("chat:messages_delivered", {
            messageIds: data.messageIds,
            storeId: data.storeId,
            buyerId: data.buyerId,
          });

          for (const senderId of data.senderIds) {
            this.emitToUser(senderId, "chat:messages_delivered", {
              messageIds: data.messageIds,
              storeId: data.storeId,
              buyerId: data.buyerId,
            });
          }
        }
      }
    } catch (error) {
      console.error(
        "[User Online] Error marking messages as delivered:",
        error
      );
    }
  }
}

module.exports = ChatSocketHandler;
