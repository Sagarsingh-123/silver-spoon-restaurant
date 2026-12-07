
import express from "express";

import {
  createReview,
  getReviews,
  getPublicReviews,
  updateReviewStatus,
  deleteReview,
} from "../controllers/reviewController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: only approved reviews
router.get("/public", getPublicReviews);

// Public: customer submits review
router.post("/", createReview);

// Admin: get all reviews
router.get(
  "/",
  protectAdmin,
  requireModule("reviews"),
  getReviews
);

// Admin: update review status
router.put(
  "/:id/status",
  protectAdmin,
  requireModule("reviews"),
  updateReviewStatus
);

// Admin: delete review
router.delete(
  "/:id",
  protectAdmin,
  requireModule("reviews"),
  deleteReview
);

export default router;
