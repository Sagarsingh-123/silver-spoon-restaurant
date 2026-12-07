
import express from "express";

import {
  getCustomers,
  createCustomer,
} from "../controllers/customerController.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin: get all customers
router.get(
  "/",
  protectAdmin,
  requireModule("customers"),
  getCustomers
);

// Admin: create customer account
router.post(
  "/",
  protectAdmin,
  requireModule("customers"),
  createCustomer
);

export default router;
