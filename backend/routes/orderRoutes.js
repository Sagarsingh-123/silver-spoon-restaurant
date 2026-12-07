
import express from "express";

import {
  getOrders,
  getMyOrders,
  createOrder,
  updateOrder,
  deleteOrder,
} from "../controllers/orderController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

import protectCustomer from "../middleware/authCustomer.js";
import optionalCustomer from "../middleware/optionalCustomer.js";

const router = express.Router();

// Customer: Place order (Login optional)
router.post("/", optionalCustomer, createOrder);

// Customer: View own orders (Login required)
router.get("/my-orders", protectCustomer, getMyOrders);

// Admin: View all orders
router.get("/", protectAdmin, requireModule("orders"), getOrders);

// Admin: Update order
router.put("/:id", protectAdmin, requireModule("orders"), updateOrder);

// Admin: Delete order
router.delete("/:id", protectAdmin, requireModule("orders"), deleteOrder);

export default router;
