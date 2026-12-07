
import express from "express";
import Settings from "../models/Settings.js";

import protectAdmin, {
  requireModule,
  requireOwner,
} from "../middleware/authMiddleware.js";

import {
  encryptPaymentSecret,
} from "../utils/paymentEncryption.js";

const router = express.Router();

// Public: Get Restaurant Settings
router.get("/", async (req, res) => {
  try {
    let settings = await Settings.findOne();

    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      settings: {
        restaurantName: settings.restaurantName,
        phone: settings.phone,
        email: settings.email,
        address: settings.address,
        openingHours: settings.openingHours,
        currency: settings.currency,
        websiteEnabled: settings.websiteEnabled,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch settings",
      error: error.message,
    });
  }
});

// Admin: Update Restaurant Settings
router.put(
  "/",
  protectAdmin,
  requireModule("settings"),
  async (req, res) => {
    try {
      const allowedFields = [
        "restaurantName",
        "phone",
        "email",
        "address",
        "openingHours",
        "currency",
        "websiteEnabled",
      ];

      const updates = {};

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });

      let settings = await Settings.findOne();

      if (!settings) {
        settings = await Settings.create(updates);
      } else {
        Object.assign(settings, updates);
        await settings.save();
      }

      res.status(200).json({
        success: true,
        message: "Settings updated successfully",
        settings: {
          restaurantName: settings.restaurantName,
          phone: settings.phone,
          email: settings.email,
          address: settings.address,
          openingHours: settings.openingHours,
          currency: settings.currency,
          websiteEnabled: settings.websiteEnabled,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to update settings",
        error: error.message,
      });
    }
  }
);

// Owner: Get Razorpay Gateway Settings
router.get(
  "/payment-gateway",
  protectAdmin,
  requireOwner,
  async (req, res) => {
    try {
      let settings = await Settings.findOne();

      if (!settings) {
        settings = await Settings.create({});
      }

      const gateway = settings.paymentGateway || {};

      res.status(200).json({
        success: true,
        paymentGateway: {
          provider: gateway.provider || "razorpay",
          enabled: Boolean(gateway.enabled),
          mode: gateway.mode || "test",
          keyId: gateway.keyId || "",
          hasKeySecret: Boolean(gateway.encryptedKeySecret),
          hasWebhookSecret: Boolean(gateway.encryptedWebhookSecret),
          configuredAt: gateway.configuredAt || null,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to fetch payment gateway settings",
        error: error.message,
      });
    }
  }
);

// Owner: Save Razorpay Gateway Settings
router.put(
  "/payment-gateway",
  protectAdmin,
  requireOwner,
  async (req, res) => {
    try {
      const {
        enabled,
        mode,
        keyId,
        keySecret,
        webhookSecret,
        clearWebhookSecret,
      } = req.body;

      if (typeof enabled !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Invalid online payment status",
        });
      }

      if (!["test", "live"].includes(mode)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Razorpay mode",
        });
      }

      let settings = await Settings.findOne().select(
        "+paymentGateway.encryptedKeySecret +paymentGateway.encryptedWebhookSecret"
      );

      if (!settings) {
        settings = await Settings.create({});
      }

      const gateway = settings.paymentGateway;

      if (keyId !== undefined) {
        gateway.keyId = String(keyId).trim();
      }

      if (keySecret && String(keySecret).trim()) {
        gateway.encryptedKeySecret = encryptPaymentSecret(
          String(keySecret).trim()
        );
      }

      if (webhookSecret && String(webhookSecret).trim()) {
        gateway.encryptedWebhookSecret = encryptPaymentSecret(
          String(webhookSecret).trim()
        );
      }

      if (clearWebhookSecret === true) {
        gateway.encryptedWebhookSecret = "";
      }

      if (enabled) {
        if (!gateway.keyId) {
          return res.status(400).json({
            success: false,
            message: "Razorpay Key ID is required",
          });
        }

        if (!gateway.encryptedKeySecret) {
          return res.status(400).json({
            success: false,
            message: "Razorpay Key Secret is required",
          });
        }
      }

      gateway.provider = "razorpay";
      gateway.enabled = enabled;
      gateway.mode = mode;
      gateway.configuredAt = new Date();

      await settings.save();

      res.status(200).json({
        success: true,
        message: "Payment gateway settings saved successfully",
        paymentGateway: {
          provider: gateway.provider,
          enabled: gateway.enabled,
          mode: gateway.mode,
          keyId: gateway.keyId,
          hasKeySecret: Boolean(gateway.encryptedKeySecret),
          hasWebhookSecret: Boolean(gateway.encryptedWebhookSecret),
          configuredAt: gateway.configuredAt,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to update payment gateway settings",
        error: error.message,
      });
    }
  }
);

export default router;
