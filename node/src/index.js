const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const pool = require("./config/database");
const { verifySocketSession } = require("./middleware/auth");
const ChatSocketHandler = require("./socket/chatHandler");
const AuctionSocketHandler = require("./socket/auctionSocketHandler");
const AuctionService = require("./services/auctionService");

const chatRoutes = require("./routes/chat");
const pushRoutes = require("./routes/push");
const adminRoutes = require("./routes/admin");
const adminActionRoutes = require("./routes/adminAction");
const auctionRoutes = require("./routes/auction");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:8000",
      "http://localhost:3001",
      "http://localhost",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
  path: "/socket.io",
});

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:8000",
      "http://localhost:3001",
      "http://localhost",
    ],
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/chat", chatRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin-action", adminActionRoutes);
app.use("/api/auction", auctionRoutes);

io.use(verifySocketSession);

const chatHandler = new ChatSocketHandler(io);
chatHandler.initialize();

const auctionHandler = new AuctionSocketHandler(io);
auctionHandler.initialize();

app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({ error: "Internal server error" });
});

AuctionService.startScheduledMonitor();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Node.js server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
});

process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down...");
  await pool.end();
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});

module.exports = { app, io };