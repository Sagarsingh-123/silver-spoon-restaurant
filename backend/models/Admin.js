
import mongoose from "mongoose";

export const ADMIN_MODULES = [
  "menu",
  "orders",
  "reservations",
  "tables",
  "events",
  "customers",
  "reviews",
  "coupons",
  "analytics",
  "settings",
];

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      default: "admin",
      enum: ["admin"],
    },

    accountType: {
      type: String,
      enum: ["developer", "staff"],
      default: "staff",
    },

    permissions: {
      type: [
        {
          type: String,
          enum: ADMIN_MODULES,
        },
      ],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isPasswordSet: {
      type: Boolean,
      default: true,
    },

    // Incremented whenever role or access changes.
    // Existing login tokens become invalid.
    tokenVersion: {
      type: Number,
      default: 0,
    },

    passwordSetupTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    passwordSetupExpires: {
      type: Date,
      default: null,
      select: false,
    },

    resetOtpHash: {
      type: String,
      default: null,
    },

    resetOtpExpiry: {
      type: Date,
      default: null,
    },

    resetOtpAttempts: {
      type: Number,
      default: 0,
    },

    resetOtpLastSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Admin = mongoose.model("Admin", adminSchema);

export default Admin;
