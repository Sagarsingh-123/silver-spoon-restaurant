
import mongoose from "mongoose";
import crypto from "crypto";

const reservationSchema = new mongoose.Schema(
  {
    reservationId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    customerEmail: {
      type: String,
      default: "",
      trim: true,
    },

    guests: {
      type: Number,
      required: true,
      min: 1,
    },

    reservationDate: {
      type: String,
      required: true,
    },

    reservationTime: {
      type: String,
      required: true,
    },

    specialRequest: {
      type: String,
      default: "",
    },

    reservationStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Rejected",
        "Completed",
        "Cancelled",
      ],
      default: "Pending",
    },

    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RestaurantTable",
      default: null,
    },

    tableNumber: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

reservationSchema.pre("validate", function () {
  if (!this.reservationId) {
    this.reservationId = `SS-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
  }
});

const Reservation = mongoose.model("Reservation", reservationSchema);

export default Reservation;
