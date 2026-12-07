
import express from "express";

import {
  createCoupon,
  getCoupons,
  updateCoupon,
  deleteCoupon,
  applyCoupon,
} from "../controllers/couponController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Customer: apply / validate coupon
router.post("/apply", applyCoupon);

// Admin: view all coupons
router.get(
  "/",
  protectAdmin,
  requireModule("coupons"),
  getCoupons
);

// Admin: create coupon
router.post(
  "/",
  protectAdmin,
  requireModule("coupons"),
  createCoupon
);

// Admin: update coupon
router.put(
  "/:id",
  protectAdmin,
  requireModule("coupons"),
  updateCoupon
);

// Admin: delete coupon
router.delete(
  "/:id",
  protectAdmin,
  requireModule("coupons"),
  deleteCoupon
);

export default router;
