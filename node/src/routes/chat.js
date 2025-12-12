const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { verifySession, checkFeatureAccess } = require("../middleware/auth");
const pool = require("../config/database");
const ChatService = require("../services/chatService");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "/var/www/html/public/uploads/chat";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "chat-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed."
        )
      );
    }
  },
});

const chatService = new ChatService(null);

// GET /api/chat/rooms
// Get all chat rooms for the current user
router.get(
  "/rooms",
  verifySession,
  checkFeatureAccess("chat_enabled"),
  async (req, res) => {
    try {
      const { page = 1, limit = 20 } = req.query;
      const result = await chatService.getChatRooms(
        req.user.userId,
        req.user.role,
        parseInt(page),
        parseInt(limit)
      );
      res.json(result);
    } catch (error) {
      console.error("Error getting chat rooms:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// GET /api/chat/room/:storeId/:buyerId
// Get a specific chat room info
router.get(
  "/room/:storeId/:buyerId",
  verifySession,
  checkFeatureAccess("chat_enabled"),
  async (req, res) => {
    try {
      const { storeId, buyerId } = req.params;

      // Verify access
      if (req.user.role === "BUYER" && req.user.userId !== parseInt(buyerId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      if (
        req.user.role === "SELLER" &&
        req.user.storeId !== parseInt(storeId)
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      const roomInfo = await chatService.getRoomInfo(
        parseInt(storeId),
        parseInt(buyerId),
        req.user.userId,
        req.user.role
      );

      if (!roomInfo) {
        return res.status(404).json({ error: "Chat room not found" });
      }

      res.json(roomInfo);
    } catch (error) {
      console.error("Error getting room info:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// GET /api/chat/messages/:storeId/:buyerId
// Get messages for a specific chat room
router.get(
  "/messages/:storeId/:buyerId",
  verifySession,
  checkFeatureAccess("chat_enabled"),
  async (req, res) => {
    try {
      const { storeId, buyerId } = req.params;
      const { cursor, limit = 50 } = req.query;

      // Verify access
      if (req.user.role === "BUYER" && req.user.userId !== parseInt(buyerId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      if (
        req.user.role === "SELLER" &&
        req.user.storeId !== parseInt(storeId)
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      const result = await chatService.getMessages(
        parseInt(storeId),
        parseInt(buyerId),
        cursor ? parseInt(cursor) : null,
        parseInt(limit)
      );

      res.json(result);
    } catch (error) {
      console.error("Error getting messages:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// POST /api/chat/room
// Create or get a chat room (for buyer to start a chat)
router.post(
  "/room",
  verifySession,
  checkFeatureAccess("chat_enabled"),
  async (req, res) => {
    try {
      if (req.user.role !== "BUYER") {
        return res.status(403).json({ error: "Only buyers can start a chat" });
      }

      const { storeId } = req.body;
      if (!storeId) {
        return res.status(400).json({ error: "Store ID is required" });
      }

      const room = await chatService.getOrCreateRoom(
        parseInt(storeId),
        req.user.userId
      );
      const roomInfo = await chatService.getRoomInfo(
        parseInt(storeId),
        req.user.userId,
        req.user.userId,
        req.user.role
      );

      res.json({
        success: true,
        room: roomInfo,
      });
    } catch (error) {
      console.error("Error creating chat room:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// POST /api/chat/upload
// Upload an image for chat
router.post(
  "/upload",
  verifySession,
  checkFeatureAccess("chat_enabled"),
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image provided" });
      }

      const imagePath = `/public/uploads/chat/${req.file.filename}`;
      res.json({
        success: true,
        imagePath,
      });
    } catch (error) {
      console.error("Error uploading image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// GET /api/chat/stores/search
// Search stores for starting a new chat (buyers only)
router.get("/stores/search", verifySession, async (req, res) => {
  try {
    if (req.user.role !== "BUYER") {
      return res.status(403).json({ error: "Only buyers can search stores" });
    }

    const { query } = req.query;
    if (!query || query.length < 2) {
      return res.json([]);
    }

    const searchQuery = `%${query}%`;
    const result = await pool.query(
      `SELECT 
        s.store_id,
        s.store_name,
        s.store_description,
        s.store_logo_path
       FROM store s
       WHERE LOWER(s.store_name) LIKE LOWER($1)
       ORDER BY s.store_name
       LIMIT 20`,
      [searchQuery]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error searching stores:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/chat/products/search
// Search products for item preview
router.get("/products/search", verifySession, async (req, res) => {
  try {
    const { storeId, query } = req.query;
    if (!storeId || !query) {
      return res.status(400).json({ error: "Store ID and query are required" });
    }

    const products = await chatService.searchProducts(parseInt(storeId), query);
    res.json(products);
  } catch (error) {
    console.error("Error searching products:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/chat/read/:storeId/:buyerId
// Mark messages as read
router.post("/read/:storeId/:buyerId", verifySession, async (req, res) => {
  try {
    const { storeId, buyerId } = req.params;

    // Verify access
    if (req.user.role === "BUYER" && req.user.userId !== parseInt(buyerId)) {
      return res.status(403).json({ error: "Access denied" });
    }
    if (req.user.role === "SELLER" && req.user.storeId !== parseInt(storeId)) {
      return res.status(403).json({ error: "Access denied" });
    }

    await chatService.markAsRead(
      parseInt(storeId),
      parseInt(buyerId),
      req.user.userId
    );
    res.json({ success: true });
  } catch (error) {
    console.error("Error marking as read:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/chat/feature-status
// Check if chat feature is enabled
router.get("/feature-status", verifySession, async (req, res) => {
  try {
    // Check global flag
    const globalResult = await pool.query(
      `SELECT is_enabled, reason FROM user_feature_access 
       WHERE user_id IS NULL AND feature_name = 'chat_enabled'`
    );

    if (globalResult.rows.length > 0 && !globalResult.rows[0].is_enabled) {
      return res.json({
        enabled: false,
        reason: globalResult.rows[0].reason || "Fitur sedang dinonaktifkan",
        isGlobal: true,
      });
    }

    // Check user-specific flag
    const userResult = await pool.query(
      `SELECT is_enabled, reason FROM user_feature_access 
       WHERE user_id = $1 AND feature_name = 'chat_enabled'`,
      [req.user.userId]
    );

    if (userResult.rows.length > 0 && !userResult.rows[0].is_enabled) {
      return res.json({
        enabled: false,
        reason:
          userResult.rows[0].reason || "Fitur dinonaktifkan untuk akun Anda",
        isGlobal: false,
      });
    }

    res.json({ enabled: true });
  } catch (error) {
    console.error("Error checking feature status:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
