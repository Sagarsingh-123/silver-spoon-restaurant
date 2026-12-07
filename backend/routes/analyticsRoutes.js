
import express from "express";

import { getAnalytics } from "../controllers/analyticsController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin: analytics dashboard data
router.get(
  "/",
  protectAdmin,
  requireModule("analytics"),
  getAnalytics
);

export default router;
