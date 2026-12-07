import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    // Initial Event Enquiry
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

    eventType: {
      type: String,
      required: true,
      enum: [
        "Birthday Party",
        "Anniversary",
        "Kitty Party",
        "Family Get-together",
        "Farewell",
        "Friends Gathering",
        "Date Night",
        "Small Corporate Meetup",
      ],
    },

    eventDate: {
      type: String,
      required: true,
    },

    guests: {
      type: Number,
      required: true,
      min: 1,
    },

    specialRequest: {
      type: String,
      default: "",
      trim: true,
    },

    // Enquiry Status
    enquiryStatus: {
      type: String,
      enum: ["Pending", "Contacted", "Accepted", "Rejected"],
      default: "Pending",
    },

    // Final Booking Link
    bookingToken: {
      type: String,
      unique: true,
      sparse: true,
    },

    // Final Booking Details
    customerEmail: {
      type: String,
      default: "",
      trim: true,
    },

    eventTime: {
      type: String,
      default: "",
    },

    finalGuests: {
      type: Number,
      min: 1,
    },

    decorationDetails: {
      type: String,
      default: "",
      trim: true,
    },

    foodPreferences: {
      type: String,
      default: "",
      trim: true,
    },

    budget: {
      type: Number,
      min: 0,
    },

    finalSpecialRequest: {
      type: String,
      default: "",
      trim: true,
    },

    // Booking Status
    bookingStatus: {
      type: String,
      enum: [
        "Not Started",
        "Details Submitted",
        "Confirmed",
        "Cancelled",
      ],
      default: "Not Started",
    },

    // Payment Details
    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
    },

    advanceAmount: {
      type: Number,
      min: 0,
      default: 0,
    },

    razorpayOrderId: {
      type: String,
      default: "",
    },

    paymentStatus: {
      type: String,
      enum: ["Not Started", "Pending", "Paid", "Failed"],
      default: "Not Started",
    },

    paymentId: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Event = mongoose.model("Event", eventSchema);

export default Event;