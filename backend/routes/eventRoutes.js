
import express from "express";
import mongoose from "mongoose";
import {
  randomBytes,
  createHmac,
  timingSafeEqual,
} from "crypto";
import Razorpay from "razorpay";

import Event from "../models/Event.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

import {
  sendEventAdminNotification,
  sendEventEnquiryReceivedEmail,
  sendEventBookingLinkEmail,
  sendEventBookingStatusEmail,
  sendEventPaymentSuccessEmail,
} from "../config/mailer.js";

const router = express.Router();

const adminEventAccess = [
  protectAdmin,
  requireModule("events"),
];

const sendEmailSafely = async (emailFunction, ...args) => {
  try {
    await emailFunction(...args);
  } catch (error) {
    console.error("Event email error:", error.message);
  }
};

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173")
    .replace(/\/+$/, "");

const getRazorpay = () => {
  if (
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    throw new Error("Razorpay is not configured");
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

// Customer: Create Event Enquiry
router.post("/", async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      eventType,
      eventDate,
      guests,
      specialRequest,
    } = req.body;

    if (
      !customerName?.trim() ||
      !customerPhone?.trim() ||
      !customerEmail?.trim() ||
      !eventType ||
      !eventDate ||
      !guests
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    const email = customerEmail.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const phone = customerPhone.trim();

    if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number",
      });
    }

    const guestCount = Number(guests);

    if (
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Guest count must be between 1 and 100",
      });
    }

    const allowedTypes = [
      "Birthday Party",
      "Anniversary",
      "Kitty Party",
      "Family Get-together",
      "Farewell",
      "Friends Gathering",
      "Date Night",
      "Small Corporate Meetup",
    ];

    if (!allowedTypes.includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event type",
      });
    }

    const newEvent = await Event.create({
      customerName: customerName.trim(),
      customerPhone: phone,
      customerEmail: email,
      eventType,
      eventDate,
      guests: guestCount,
      specialRequest: specialRequest?.trim() || "",
    });

    await Promise.all([
      sendEmailSafely(sendEventAdminNotification, newEvent),
      sendEmailSafely(sendEventEnquiryReceivedEmail, newEvent),
    ]);

    return res.status(201).json({
      success: true,
      message: "Event enquiry submitted successfully",
      event: newEvent,
    });
  } catch (error) {
    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit event enquiry",
    });
  }
});

// Admin: Get All Event Enquiries
router.get(
  "/",
  ...adminEventAccess,
  async (req, res) => {
    try {
      const events = await Event.find().sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        events,
      });
    } catch (error) {
      console.error("Fetch events error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch event enquiries",
      });
    }
  }
);

// Customer: Get Accepted Event Using Booking Token
router.get("/booking/:token", async (req, res) => {
  try {
    const event = await Event.findOne({
      bookingToken: req.params.token,
      enquiryStatus: "Accepted",
    }).select(
      "customerName customerPhone customerEmail eventType eventDate guests specialRequest eventTime finalGuests decorationDetails foodPreferences budget finalSpecialRequest bookingStatus totalAmount advanceAmount paymentStatus"
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Booking link is invalid or enquiry is not accepted",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("Fetch event booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load booking details",
    });
  }
});

// Customer: Submit Final Event Booking Details
router.put("/booking/:token", async (req, res) => {
  try {
    const {
      customerEmail,
      eventTime,
      finalGuests,
      decorationDetails,
      foodPreferences,
      budget,
      finalSpecialRequest,
    } = req.body;

    if (!eventTime || !finalGuests || Number(finalGuests) < 1) {
      return res.status(400).json({
        success: false,
        message: "Please provide event time and valid guest count",
      });
    }

    if (
      !customerEmail?.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    if (
      budget !== undefined &&
      budget !== "" &&
      (!Number.isFinite(Number(budget)) || Number(budget) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid budget",
      });
    }

    const event = await Event.findOne({
      bookingToken: req.params.token,
      enquiryStatus: "Accepted",
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Booking link is invalid or enquiry is not accepted",
      });
    }

    if (
      event.bookingStatus === "Confirmed" ||
      event.bookingStatus === "Cancelled"
    ) {
      return res.status(400).json({
        success: false,
        message: "This booking can no longer be edited",
      });
    }

    const guestCount = Number(finalGuests);

    if (
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Final guest count must be between 1 and 100",
      });
    }

    event.customerEmail = customerEmail.trim().toLowerCase();
    event.eventTime = eventTime;
    event.finalGuests = guestCount;
    event.decorationDetails = decorationDetails?.trim() || "";
    event.foodPreferences = foodPreferences?.trim() || "";
    event.budget =
      budget === undefined || budget === ""
        ? undefined
        : Number(budget);
    event.finalSpecialRequest = finalSpecialRequest?.trim() || "";
    event.bookingStatus = "Details Submitted";

    await event.save();

    await sendEmailSafely(sendEventAdminNotification, {
      ...event.toObject(),
      customerEmail: event.customerEmail,
      specialRequest: [
        event.finalSpecialRequest,
        event.decorationDetails
          ? `Decoration: ${event.decorationDetails}`
          : "",
        event.foodPreferences
          ? `Food: ${event.foodPreferences}`
          : "",
        `Final guests: ${event.finalGuests}`,
        `Event time: ${event.eventTime}`,
        `Budget: ${event.budget ?? "Not provided"}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    return res.status(200).json({
      success: true,
      message: "Final event booking details submitted successfully",
      event,
    });
  } catch (error) {
    console.error("Submit final event details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit final event details",
    });
  }
});

// Customer: Create Event Advance Payment Order
router.post("/booking/:token/payment-order", async (req, res) => {
  try {
    const event = await Event.findOne({
      bookingToken: req.params.token,
      enquiryStatus: "Accepted",
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event booking not found",
      });
    }

    if (event.bookingStatus !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Event booking is not confirmed yet",
      });
    }

    if (!event.advanceAmount || event.advanceAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "No advance payment is required",
      });
    }

    if (event.paymentStatus === "Paid") {
      return res.status(400).json({
        success: false,
        message: "Advance payment has already been completed",
      });
    }

    const razorpay = getRazorpay();
    let gatewayOrder;

    if (event.razorpayOrderId) {
      gatewayOrder = await razorpay.orders.fetch(event.razorpayOrderId);
    } else {
      gatewayOrder = await razorpay.orders.create({
        amount: Math.round(event.advanceAmount * 100),
        currency: "INR",
        receipt: `evt_${event._id}`,
      });

      event.razorpayOrderId = gatewayOrder.id;
      event.paymentStatus = "Pending";
      await event.save();
    }

    if (
      gatewayOrder.amount !== Math.round(event.advanceAmount * 100) ||
      gatewayOrder.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment order amount does not match booking",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Advance payment order created",
      order: gatewayOrder,
      eventId: event._id,
      amount: event.advanceAmount,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Event payment order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create event advance payment order",
    });
  }
});

// Customer: Verify Event Advance Payment
router.post("/booking/:token/verify-payment", async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing payment verification details",
      });
    }

    const event = await Event.findOne({
      bookingToken: req.params.token,
      enquiryStatus: "Accepted",
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event booking not found",
      });
    }

    if (event.bookingStatus !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Event booking is not confirmed",
      });
    }

    if (event.paymentStatus === "Paid") {
      if (event.paymentId === razorpay_payment_id) {
        return res.status(200).json({
          success: true,
          message: "Payment was already verified",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Advance payment has already been completed",
      });
    }

    if (event.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Invalid Razorpay order ID",
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error("Razorpay is not configured");
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    const razorpay = getRazorpay();

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== Math.round(event.advanceAmount * 100) ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Advance payment is not confirmed",
      });
    }

    event.paymentStatus = "Paid";
    event.paymentId = razorpay_payment_id;

    await event.save();

    const recipient = adminEmailForEvents();

    await Promise.all([
      sendEmailSafely(
        sendEventPaymentSuccessEmail,
        event,
        event.customerEmail,
        false
      ),
      sendEmailSafely(
        sendEventPaymentSuccessEmail,
        event,
        recipient,
        true
      ),
    ]);

    return res.status(200).json({
      success: true,
      message: "Event advance payment verified successfully",
      event,
    });
  } catch (error) {
    console.error("Event payment verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Event payment verification failed",
    });
  }
});

// Admin: Update Enquiry Status and Generate Booking Link
router.put(
  "/:id/status",
  ...adminEventAccess,
  async (req, res) => {
    try {
      const { enquiryStatus } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid enquiry ID",
        });
      }

      const allowedStatuses = [
        "Pending",
        "Contacted",
        "Accepted",
        "Rejected",
      ];

      if (!allowedStatuses.includes(enquiryStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid enquiry status",
        });
      }

      const event = await Event.findById(req.params.id);

      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Enquiry not found",
        });
      }

      const previousStatus = event.enquiryStatus;

      if (
        previousStatus === "Accepted" &&
        enquiryStatus === "Rejected" &&
        event.bookingStatus !== "Not Started"
      ) {
        return res.status(400).json({
          success: false,
          message: "This enquiry already has a booking in progress",
        });
      }

      event.enquiryStatus = enquiryStatus;

      let bookingUrl = null;

      if (enquiryStatus === "Accepted") {
        if (!event.bookingToken) {
          event.bookingToken = randomBytes(24).toString("hex");
        }

        bookingUrl =
          `${getFrontendUrl()}/#event-booking/${event.bookingToken}`;
      }

      await event.save();

      if (previousStatus !== enquiryStatus) {
        if (enquiryStatus === "Accepted") {
          await sendEmailSafely(
            sendEventBookingLinkEmail,
            event,
            bookingUrl
          );
        } else if (
          enquiryStatus === "Rejected" &&
          event.customerEmail
        ) {
          await sendEmailSafely(sendEventBookingStatusEmail, {
            ...event.toObject(),
            bookingStatus: "Cancelled",
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Enquiry status updated successfully",
        event,
        bookingUrl,
      });
    } catch (error) {
      console.error("Update event enquiry status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update enquiry status",
      });
    }
  }
);

// Admin: Confirm or Cancel Final Event Booking
router.put(
  "/:id/booking-status",
  ...adminEventAccess,
  async (req, res) => {
    try {
      const { bookingStatus, totalAmount, advanceAmount } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID",
        });
      }

      if (!["Confirmed", "Cancelled"].includes(bookingStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status",
        });
      }

      const event = await Event.findById(req.params.id);

      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Event booking not found",
        });
      }

      if (event.bookingStatus !== "Details Submitted") {
        return res.status(400).json({
          success: false,
          message: "Only submitted bookings can be confirmed or cancelled",
        });
      }

      if (bookingStatus === "Confirmed") {
        const total = Number(totalAmount);
        const advance = Number(advanceAmount);

        if (
          totalAmount === undefined ||
          advanceAmount === undefined ||
          totalAmount === "" ||
          advanceAmount === "" ||
          !Number.isFinite(total) ||
          !Number.isFinite(advance) ||
          total < 0 ||
          advance < 0 ||
          advance > total
        ) {
          return res.status(400).json({
            success: false,
            message: "Please enter valid total and advance amounts",
          });
        }

        event.totalAmount = total;
        event.advanceAmount = advance;
        event.paymentStatus = advance > 0 ? "Pending" : "Not Started";
        event.razorpayOrderId = "";
        event.paymentId = "";
      }

      event.bookingStatus = bookingStatus;

      await event.save();

      await sendEmailSafely(sendEventBookingStatusEmail, event);

      return res.status(200).json({
        success: true,
        message: `Event booking ${bookingStatus.toLowerCase()} successfully`,
        event,
      });
    } catch (error) {
      console.error("Update event booking status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update event booking",
      });
    }
  }
);

// Admin: Delete Event Enquiry
router.delete(
  "/:id",
  ...adminEventAccess,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid enquiry ID",
        });
      }

      const event = await Event.findByIdAndDelete(req.params.id);

      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Enquiry not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Enquiry deleted successfully",
      });
    } catch (error) {
      console.error("Delete event error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete event enquiry",
      });
    }
  }
);

function adminEmailForEvents() {
  return process.env.ADMIN_EMAIL || process.env.EMAIL_USER || "";
}

export default router;
