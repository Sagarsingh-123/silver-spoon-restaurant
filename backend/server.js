
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";

import connectDB from "./config/db.js";
import Order from "./models/Order.js";

import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import customerAuthRoutes from "./routes/customerAuthRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import adminManagementRoutes from "./routes/adminManagementRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

app.set("io", io);

app.use(cors());
app.use(express.json());

connectDB();

// Customer Socket.IO authentication
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token || !process.env.JWT_SECRET) {
      return next(
        new Error("Customer authentication required")
      );
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role !== "customer" || !decoded.id) {
      return next(new Error("Customer access only"));
    }

    socket.customerId = decoded.id;
    next();
  } catch (error) {
    next(new Error("Invalid customer session"));
  }
});

// Socket connection
io.on("connection", (socket) => {
  console.log("Customer socket connected:", socket.id);

  socket.on("join-order-room", async (orderId) => {
    try {
      if (
        typeof orderId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(orderId)
      ) {
        return;
      }

      const order = await Order.findOne({
        _id: orderId,
        customerId: socket.customerId,
      });

      if (order) {
        socket.join(`order-${orderId}`);

        console.log(
          "Customer joined own order room:",
          orderId
        );
      }
    } catch (error) {
      console.error("Order room error:", error.message);
    }
  });

  socket.on("disconnect", () => {
    console.log(
      "Customer socket disconnected:",
      socket.id
    );
  });
});

// Existing API routes
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/customer-auth", customerAuthRoutes);

// New Owner-only Admin Management API
app.use("/api/admin-management", adminManagementRoutes);

// Home Route
app.get("/", (req, res) => {
  res.send("Silver Spoon Restaurant API is running!");
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log("Socket.IO is ready!");
});
