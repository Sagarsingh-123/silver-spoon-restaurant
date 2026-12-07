
import express from "express";

import {
  getPaymentConfiguration,
  createPaymentOrder,
  verifyPayment,
  handlePaymentFailure,
} from "../controllers/paymentController.js";

import optionalCustomer from "../middleware/optionalCustomer.js";

const router = express.Router();

// Public: Check whether online payment is enabled
router.get("/config", getPaymentConfiguration);

// Customer: Create online payment order
router.post(
  "/create-order",
  optionalCustomer,
  createPaymentOrder
);

// Customer: Verify successful payment
router.post("/verify", verifyPayment);

// Customer: Handle failed payment callback
router.post("/failed", handlePaymentFailure);

export default router;
