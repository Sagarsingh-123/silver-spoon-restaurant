import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";

import Customer from "../models/Customer.js";

const router = express.Router();

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

// CUSTOMER SIGNUP
router.post("/signup", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration missing",
      });
    }

    const cleanEmail = normalizeEmail(email);

    const existingCustomer = await Customer.findOne({
      email: cleanEmail,
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const customer = await Customer.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      password: hashedPassword,
      isPasswordSet: true,
    });

    const token = jwt.sign(
      {
        id: customer._id,
        role: "customer",
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      success: true,
      message: "Customer account created successfully",
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    console.error("Customer signup error:", error);

    return res.status(500).json({
      success: false,
      message: "Signup failed",
    });
  }
});

// CUSTOMER LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration missing",
      });
    }

    const customer = await Customer.findOne({
      email: normalizeEmail(email),
    }).select("+password");

    if (
      !customer ||
      !customer.isPasswordSet ||
      !customer.password ||
      !(await bcrypt.compare(password, customer.password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: customer._id,
        role: "customer",
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Customer login successful",
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
    });
  } catch (error) {
    console.error("Customer login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

// CUSTOMER SET PASSWORD USING INVITATION TOKEN
router.post("/set-password", async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Token and new password are required.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const hashedToken = createHash("sha256")
      .update(String(token))
      .digest("hex");

    const customer = await Customer.findOne({
      passwordSetupToken: hashedToken,
      passwordSetupExpires: { $gt: new Date() },
      isPasswordSet: false,
    }).select("+passwordSetupToken +passwordSetupExpires");

    if (!customer) {
      return res.status(400).json({
        success: false,
        message: "This password setup link is invalid, expired or already used.",
      });
    }

    customer.password = await bcrypt.hash(password, 12);
    customer.isPasswordSet = true;

    // Make the invitation token single-use
    customer.passwordSetupToken = undefined;
    customer.passwordSetupExpires = undefined;

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Password set successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Customer password setup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to set password. Please try again.",
    });
  }
});

export default router;