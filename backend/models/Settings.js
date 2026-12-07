
import mongoose from "mongoose";

const paymentGatewaySchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ["razorpay"],
      default: "razorpay",
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    mode: {
      type: String,
      enum: ["test", "live"],
      default: "test",
    },
    keyId: {
      type: String,
      default: "",
      trim: true,
    },
    encryptedKeySecret: {
      type: String,
      default: "",
      select: false,
    },
    encryptedWebhookSecret: {
      type: String,
      default: "",
      select: false,
    },
    configuredAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    restaurantName: {
      type: String,
      default: "Silver Spoon Restaurant",
    },
    phone: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    openingHours: {
      type: String,
      default: "10:00 AM - 10:00 PM",
    },
    currency: {
      type: String,
      default: "INR",
    },
    websiteEnabled: {
      type: Boolean,
      default: true,
    },
    paymentGateway: {
      type: paymentGatewaySchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model("Settings", settingsSchema);

export default Settings;
