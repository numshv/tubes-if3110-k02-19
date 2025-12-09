const express = require("express");
const router = express.Router();
const { verifySession } = require("../middleware/auth");
const pushService = require("../services/pushNotification");
const { vapidPublicKey, pushEnabled } = require("../config/webpush");

// GET /api/push/vapid-public-key
// Get the VAPID public key
router.get("/vapid-public-key", (req, res) => {
  if (!pushEnabled || !vapidPublicKey) {
    return res.status(503).json({
      error: "Push notifications not configured",
      publicKey: null,
    });
  }
  res.json({ publicKey: vapidPublicKey });
});

// POST /api/push/subscribe
// Subscribe to push notifications
router.post("/subscribe", verifySession, async (req, res) => {
  try {
    if (!pushEnabled) {
      return res
        .status(503)
        .json({ error: "Push notifications not configured" });
    }

    const subscription = req.body;
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ error: "Invalid subscription" });
    }

    const result = await pushService.subscribe(req.user.userId, subscription);
    res.json(result);
  } catch (error) {
    console.error("Error subscribing to push:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/push/unsubscribe
// Unsubscribe from push notifications
router.post("/unsubscribe", verifySession, async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) {
      return res.status(400).json({ error: "Endpoint is required" });
    }

    const result = await pushService.unsubscribe(req.user.userId, endpoint);
    res.json(result);
  } catch (error) {
    console.error("Error unsubscribing from push:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/push/preferences
// Get push notification preferences
router.get("/preferences", verifySession, async (req, res) => {
  try {
    const preferences = await pushService.getPreferences(req.user.userId);
    res.json(preferences);
  } catch (error) {
    console.error("Error getting preferences:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT/POST /api/push/preferences
// Update push notification preferences
router.put("/preferences", verifySession, async (req, res) => {
  try {
    const {
      chat_notifications,
      email_notifications,
      chatEnabled,
      auctionEnabled,
      orderEnabled,
    } = req.body;
    const result = await pushService.updatePreferences(req.user.userId, {
      chatEnabled: chat_notifications ?? chatEnabled ?? true,
      emailEnabled: email_notifications ?? false,
      auctionEnabled,
      orderEnabled,
    });
    res.json(result);
  } catch (error) {
    console.error("Error updating preferences:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/preferences", verifySession, async (req, res) => {
  try {
    const {
      chat_notifications,
      email_notifications,
      chatEnabled,
      auctionEnabled,
      orderEnabled,
    } = req.body;
    const result = await pushService.updatePreferences(req.user.userId, {
      chatEnabled: chat_notifications ?? chatEnabled ?? true,
      emailEnabled: email_notifications ?? false,
      auctionEnabled,
      orderEnabled,
    });
    res.json(result);
  } catch (error) {
    console.error("Error updating preferences:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notify/payment", async (req, res) => {
  try {
    const { userId, status, orderId } = req.body;
    await pushService.sendPaymentNotification(userId, status, orderId);
    res.json({ success: true });
  } catch (error) {
    console.error("Error sending payment notification:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notify/new-order", async (req, res) => {
  const { storeOwnerId, buyerName, orderId } = req.body;
  await pushService.sendNewOrderToSeller(storeOwnerId, buyerName, orderId);
  res.json({ success: true });
});

router.post("/notify/order-status", async (req, res) => {
  const { userId, orderId, status } = req.body;
  await pushService.sendOrderNotification(userId, orderId, status);
  res.json({ success: true });
});
module.exports = router;
