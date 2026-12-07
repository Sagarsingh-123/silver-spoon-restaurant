
import mongoose from "mongoose";

const adminOwnershipSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "primary",
      unique: true,
      required: true,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    pendingOwnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    transferTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    transferExpiresAt: {
      type: Date,
      default: null,
    },

    transferInitiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const AdminOwnership = mongoose.model(
  "AdminOwnership",
  adminOwnershipSchema
);

export default AdminOwnership;
