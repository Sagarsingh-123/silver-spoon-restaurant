import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  randomInt,
  createHmac,
  timingSafeEqual,
} from "crypto";

import Admin from "../models/Admin.js";
import { sendResetOtp } from "../config/mailer.js";
import { getOwnershipState } from "../utils/ownership.js";
import { ADMIN_MODULES } from "../middleware/authMiddleware.js";

const router = express.Router();

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const hashOtp = (email, otp) => {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");
};

// Admin Login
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

    const normalizedEmail = normalizeEmail(email);

    const admin = await Admin.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (
      !admin ||
      admin.isPasswordSet === false ||
      !(await bcrypt.compare(password, admin.password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your admin access has been revoked. Contact the Owner.",
      });
    }

    const ownership = await getOwnershipState();

    const isOwner =
      Boolean(ownership) &&
      ownership.ownerId.toString() === admin._id.toString();

    const isDeveloper =
      !isOwner && admin.accountType === "developer";

    const accountType = isOwner
      ? "owner"
      : isDeveloper
        ? "developer"
        : "staff";

    const token = jwt.sign(
      {
        id: admin._id.toString(),
        role: "admin",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: "admin",
        accountType,
        isOwner,
        isDeveloper,
        isStaff: !isOwner && !isDeveloper,
        isActive: admin.isActive !== false,
        permissions:
          isOwner || isDeveloper
            ? [...ADMIN_MODULES]
            : admin.permissions || [],
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
});

// Forgot Password - Send OTP
router.post("/forgot-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server configuration error",
      });
    }

    const admin = await Admin.findOne({ email });

    const genericMessage =
      "If this email is registered, an OTP will be sent.";

    if (
      !admin ||
      admin.isPasswordSet === false ||
      admin.isActive === false
    ) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    if (
      admin.resetOtpLastSentAt &&
      Date.now() - admin.resetOtpLastSentAt.getTime() < 60000
    ) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    const otp = String(randomInt(100000, 1000000));

    admin.resetOtpHash = hashOtp(email, otp);
    admin.resetOtpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    admin.resetOtpAttempts = 0;
    admin.resetOtpLastSentAt = new Date();

    await admin.save();

    try {
      await sendResetOtp(email, otp);
    } catch (mailError) {
      console.error(
        "Reset email sending failed:",
        mailError.message
      );

      admin.resetOtpHash = null;
      admin.resetOtpExpiry = null;
      admin.resetOtpAttempts = 0;

      await admin.save();

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while requesting OTP",
    });
  }
});

// Verify OTP and Reset Password
router.post("/reset-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();
    const newPassword = req.body.newPassword;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and new password are required",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters long",
      });
    }

    const admin = await Admin.findOne({ email }).select("+password");

    if (
      !admin ||
      admin.isPasswordSet === false ||
      admin.isActive === false ||
      !admin.resetOtpHash ||
      !admin.resetOtpExpiry ||
      admin.resetOtpExpiry.getTime() < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    if ((admin.resetOtpAttempts || 0) >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many attempts. Request a new OTP.",
      });
    }

    const submittedHash = Buffer.from(
      hashOtp(email, otp),
      "hex"
    );

    const savedHash = Buffer.from(
      admin.resetOtpHash,
      "hex"
    );

    const isValid =
      submittedHash.length === savedHash.length &&
      timingSafeEqual(submittedHash, savedHash);

    if (!isValid) {
      admin.resetOtpAttempts =
        (admin.resetOtpAttempts || 0) + 1;

      await admin.save();

      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 12);

    admin.resetOtpHash = null;
    admin.resetOtpExpiry = null;
    admin.resetOtpAttempts = 0;
    admin.resetOtpLastSentAt = null;

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please login again.",
    });
  } catch (error) {
    console.error("Password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while resetting password",
    });
  }
});

export default router;