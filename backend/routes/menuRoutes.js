
import express from "express";

import {
  getMenuItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from "../controllers/menuController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: Customers can view menu
router.get("/", getMenuItems);

// Admin: Menu permission required
router.post("/", protectAdmin, requireModule("menu"), addMenuItem);
router.put("/:id", protectAdmin, requireModule("menu"), updateMenuItem);
router.delete("/:id", protectAdmin, requireModule("menu"), deleteMenuItem);

export default router;
