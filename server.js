require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const { connectRedis } = require("./utils/cache");
const feedRoutes = require("./routes/feed");

const app = express();
const server = http.createServer(app); // wrap express in http server for Socket.IO

// ─── Socket.IO Setup ────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
  // Bonus: enable reconnection on client side via these settings
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Make io accessible in route handlers via req.app.get("io")
app.set("io", io);

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/feed", feedRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("💥 Unhandled error:", err.message);
  res.status(500).json({ success: false, message: "Internal server error" });
});

// ─── Socket.IO Events ────────────────────────────────────────────────────────
// Track connected client socket IDs to prevent duplicate events
const connectedClients = new Set();

io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  connectedClients.add(socket.id);

  // Bonus: handle client reconnect acknowledgement
  socket.on("client_reconnected", (data) => {
    console.log(`🔄 Client reconnected: ${socket.id}`, data);
  });

  socket.on("disconnect", (reason) => {
    console.log(`❌ Client disconnected: ${socket.id} | Reason: ${reason}`);
    connectedClients.delete(socket.id);
  });

  // Send current connection count to all clients
  io.emit("connection_count", { count: connectedClients.size });
});

// ─── Database + Redis + Start Server ─────────────────────────────────────────
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/syncup";

const startServer = async () => {
  try {
    // Connect MongoDB
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected");

    // Connect Redis (non-blocking — app works even if Redis is down)
    await connectRedis();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Socket.IO ready`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();
