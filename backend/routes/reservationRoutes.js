
import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import Reservation from "../models/Reservation.js";
import RestaurantTable from "../models/RestaurantTable.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

import protectCustomer from "../middleware/authCustomer.js";

import {
  sendReservationAdminNotification,
  sendReservationReceivedEmail,
  sendReservationStatusEmail,
  sendReservationCancellationAdminNotification,
} from "../config/mailer.js";

const router = express.Router();

const adminReservationAccess = [
  protectAdmin,
  requireModule("reservations"),
];

// Email errors should not interrupt reservation operations
const sendEmailSafely = async (emailFunction, reservation) => {
  try {
    await emailFunction(reservation);
  } catch (error) {
    console.error("Reservation Email Error:", error.message);
  }
};

// Optional customer authentication for public bookings
const optionalCustomerAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Invalid customer authorization",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration missing",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "customer" || !decoded.id) {
      return res.status(403).json({
        success: false,
        message: "Customer access only",
      });
    }

    req.customer = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired customer session",
    });
  }
};

// Customer: Create reservation
router.post("/", optionalCustomerAuth, async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      guests,
      reservationDate,
      reservationTime,
      specialRequest,
    } = req.body;

    const guestCount = Number(guests);

    if (
      !customerName?.trim() ||
      !customerPhone?.trim() ||
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      !reservationDate ||
      !reservationTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields correctly",
      });
    }

    const reservation = await Reservation.create({
      customerId: req.customer?.id || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim() || "",
      guests: guestCount,
      reservationDate,
      reservationTime,
      specialRequest: specialRequest?.trim() || "",
    });

    await Promise.all([
      sendEmailSafely(sendReservationAdminNotification, reservation),
      sendEmailSafely(sendReservationReceivedEmail, reservation),
    ]);

    return res.status(201).json({
      success: true,
      message: "Reservation created successfully",
      reservation,
    });
  } catch (error) {
    console.error("Reservation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create reservation",
    });
  }
});

// Customer: Get own reservations
router.get("/my-reservations", protectCustomer, async (req, res) => {
  try {
    const reservations = await Reservation.find({
      customerId: req.customer.id,
    })
      .populate("tableId", "tableNumber capacity")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      reservations,
    });
  } catch (error) {
    console.error("My Reservations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your reservations",
    });
  }
});

// Customer: Cancel own reservation
router.put("/:id/cancel", protectCustomer, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reservation ID",
      });
    }

    const reservation = await Reservation.findOne({
      _id: req.params.id,
      customerId: req.customer.id,
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    if (!["Pending", "Confirmed"].includes(reservation.reservationStatus)) {
      return res.status(400).json({
        success: false,
        message: "This reservation cannot be cancelled",
      });
    }

    const previousTableNumber = reservation.tableNumber || "";

    reservation.reservationStatus = "Cancelled";
    reservation.tableId = null;
    reservation.tableNumber = "";

    await reservation.save();

    const cancellationEmailData = {
      ...reservation.toObject(),
      tableNumber: previousTableNumber,
    };

    await Promise.all([
      sendEmailSafely(
        sendReservationCancellationAdminNotification,
        cancellationEmailData
      ),
      sendEmailSafely(
        sendReservationStatusEmail,
        reservation
      ),
    ]);

    return res.status(200).json({
      success: true,
      message: "Reservation cancelled successfully",
      reservation,
    });
  } catch (error) {
    console.error("Cancel Reservation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel reservation",
    });
  }
});

// Admin: Get all reservations
router.get(
  "/",
  ...adminReservationAccess,
  async (req, res) => {
    try {
      const reservations = await Reservation.find()
        .populate("tableId", "tableNumber capacity")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        reservations,
      });
    } catch (error) {
      console.error("Fetch Reservations Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch reservations",
      });
    }
  }
);

// Admin: Assign table to confirmed reservation
router.put(
  "/:id/table",
  ...adminReservationAccess,
  async (req, res) => {
    try {
      const { tableId } = req.body;

      if (
        !mongoose.isValidObjectId(req.params.id) ||
        !mongoose.isValidObjectId(tableId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid reservation or table ID",
        });
      }

      const reservation = await Reservation.findById(req.params.id);

      if (!reservation) {
        return res.status(404).json({
          success: false,
          message: "Reservation not found",
        });
      }

      if (reservation.reservationStatus !== "Confirmed") {
        return res.status(400).json({
          success: false,
          message: "Only confirmed reservations can be assigned a table",
        });
      }

      const table = await RestaurantTable.findOne({
        _id: tableId,
        isActive: true,
      });

      if (!table) {
        return res.status(404).json({
          success: false,
          message: "Active table not found",
        });
      }

      if (table.capacity < reservation.guests) {
        return res.status(400).json({
          success: false,
          message: `This table can accommodate only ${table.capacity} guests`,
        });
      }

      const conflictingReservation = await Reservation.findOne({
        _id: { $ne: reservation._id },
        tableId: table._id,
        reservationDate: reservation.reservationDate,
        reservationTime: reservation.reservationTime,
        reservationStatus: "Confirmed",
      });

      if (conflictingReservation) {
        return res.status(409).json({
          success: false,
          message: "This table is already assigned for this date and time",
        });
      }

      reservation.tableId = table._id;
      reservation.tableNumber = table.tableNumber;

      await reservation.save();

      return res.status(200).json({
        success: true,
        message: "Table assigned successfully",
        reservation,
      });
    } catch (error) {
      console.error("Assign Table Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to assign table",
      });
    }
  }
);

// Admin: Update reservation status
router.put(
  "/:id/status",
  ...adminReservationAccess,
  async (req, res) => {
    try {
      const { reservationStatus } = req.body;

      const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Rejected",
        "Completed",
        "Cancelled",
      ];

      if (!allowedStatuses.includes(reservationStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid reservation status",
        });
      }

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid reservation ID",
        });
      }

      const reservation = await Reservation.findById(req.params.id);

      if (!reservation) {
        return res.status(404).json({
          success: false,
          message: "Reservation not found",
        });
      }

      const statusChanged =
        reservation.reservationStatus !== reservationStatus;

      reservation.reservationStatus = reservationStatus;

      if (["Rejected", "Cancelled"].includes(reservationStatus)) {
        reservation.tableId = null;
        reservation.tableNumber = "";
      }

      await reservation.save();

      if (statusChanged) {
        await sendEmailSafely(sendReservationStatusEmail, reservation);
      }

      return res.status(200).json({
        success: true,
        message: statusChanged
          ? "Reservation status updated successfully"
          : "Reservation status is already the same",
        reservation,
      });
    } catch (error) {
      console.error("Update Reservation Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update reservation",
      });
    }
  }
);

// Admin: Delete reservation
router.delete(
  "/:id",
  ...adminReservationAccess,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid reservation ID",
        });
      }

      const reservation = await Reservation.findByIdAndDelete(
        req.params.id
      );

      if (!reservation) {
        return res.status(404).json({
          success: false,
          message: "Reservation not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Reservation deleted successfully",
      });
    } catch (error) {
      console.error("Delete Reservation Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to delete reservation",
      });
    }
  }
);

export default router;
