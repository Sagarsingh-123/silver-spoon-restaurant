
import express from "express";
import mongoose from "mongoose";

import RestaurantTable from "../models/RestaurantTable.js";
import Reservation from "../models/Reservation.js";

import protectAdmin, {
  requireModule,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Full Table Management access
const adminTableAccess = [
  protectAdmin,
  requireModule("tables"),
];

// Reservations OR Tables permission required
const requireReservationOrTableAccess = (req, res, next) => {
  const hasAccess =
    req.admin?.isOwner ||
    req.admin?.isDeveloper ||
    req.admin?.permissions?.includes("reservations") ||
    req.admin?.permissions?.includes("tables");

  if (hasAccess) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "You do not have permission to check table availability",
  });
};

// Admin: Get all tables
router.get("/", ...adminTableAccess, async (req, res) => {
  try {
    const tables = await RestaurantTable.find().sort({
      tableNumber: 1,
    });

    return res.status(200).json({
      success: true,
      tables,
    });
  } catch (error) {
    console.error("Fetch Tables Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch tables",
    });
  }
});

// Admin: Check available tables
// Reservations OR Tables permission is sufficient
router.get(
  "/availability",
  protectAdmin,
  requireReservationOrTableAccess,
  async (req, res) => {
    try {
      const { date, time, guests } = req.query;
      const guestCount = Number(guests);

      if (
        !date ||
        !time ||
        !Number.isInteger(guestCount) ||
        guestCount < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Date, time and valid guest count are required",
        });
      }

      const assignedReservations = await Reservation.find({
        reservationDate: date,
        reservationTime: time,
        reservationStatus: "Confirmed",
        tableId: { $ne: null },
      }).select("tableId");

      const assignedTableIds = assignedReservations.map(
        (reservation) => reservation.tableId
      );

      const tables = await RestaurantTable.find({
        isActive: true,
        capacity: { $gte: guestCount },
        _id: { $nin: assignedTableIds },
      }).sort({ capacity: 1 });

      return res.status(200).json({
        success: true,
        tables,
      });
    } catch (error) {
      console.error("Table Availability Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to check table availability",
      });
    }
  }
);

// Admin: Add table
router.post("/", ...adminTableAccess, async (req, res) => {
  try {
    const {
      tableNumber,
      capacity,
      section,
      description,
    } = req.body;

    const guestCapacity = Number(capacity);

    if (
      !tableNumber?.trim() ||
      !Number.isInteger(guestCapacity) ||
      guestCapacity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid table number and capacity are required",
      });
    }

    const existingTable = await RestaurantTable.findOne({
      tableNumber: tableNumber.trim(),
    });

    if (existingTable) {
      return res.status(409).json({
        success: false,
        message: "This table number already exists",
      });
    }

    const table = await RestaurantTable.create({
      tableNumber: tableNumber.trim(),
      capacity: guestCapacity,
      section: section?.trim() || "Main Hall",
      description: description?.trim() || "",
    });

    return res.status(201).json({
      success: true,
      message: "Table added successfully",
      table,
    });
  } catch (error) {
    console.error("Add Table Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to add table",
    });
  }
});

// Admin: Update table
router.put("/:id", ...adminTableAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
    }

    const table = await RestaurantTable.findById(req.params.id);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const {
      tableNumber,
      capacity,
      section,
      description,
      isActive,
    } = req.body;

    if (tableNumber !== undefined) {
      if (!tableNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: "Table number cannot be empty",
        });
      }

      const duplicate = await RestaurantTable.findOne({
        tableNumber: tableNumber.trim(),
        _id: { $ne: table._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This table number already exists",
        });
      }

      table.tableNumber = tableNumber.trim();
    }

    if (capacity !== undefined) {
      const guestCapacity = Number(capacity);

      if (!Number.isInteger(guestCapacity) || guestCapacity < 1) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be at least one",
        });
      }

      const assignedReservations = await Reservation.find({
        tableId: table._id,
        reservationStatus: "Confirmed",
      }).select("guests");

      const largestBooking = assignedReservations.reduce(
        (max, reservation) =>
          Math.max(max, reservation.guests),
        0
      );

      if (guestCapacity < largestBooking) {
        return res.status(400).json({
          success: false,
          message: `This table has a confirmed booking for ${largestBooking} guests`,
        });
      }

      table.capacity = guestCapacity;
    }

    if (section !== undefined) {
      table.section = section.trim();
    }

    if (description !== undefined) {
      table.description = description.trim();
    }

    if (isActive !== undefined) {
      if (isActive === false) {
        const assignedReservation = await Reservation.findOne({
          tableId: table._id,
          reservationStatus: "Confirmed",
        });

        if (assignedReservation) {
          return res.status(400).json({
            success: false,
            message:
              "This table has a confirmed reservation. Reassign it before deactivating.",
          });
        }
      }

      table.isActive = Boolean(isActive);
    }

    await table.save();

    return res.status(200).json({
      success: true,
      message: "Table updated successfully",
      table,
    });
  } catch (error) {
    console.error("Update Table Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update table",
    });
  }
});

// Admin: Delete table
router.delete("/:id", ...adminTableAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
    }

    const table = await RestaurantTable.findById(req.params.id);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const assignedReservation = await Reservation.findOne({
      tableId: table._id,
      reservationStatus: "Confirmed",
    });

    if (assignedReservation) {
      return res.status(400).json({
        success: false,
        message:
          "This table has a confirmed reservation. Reassign it before deleting.",
      });
    }

    await table.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Table deleted successfully",
    });
  } catch (error) {
    console.error("Delete Table Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete table",
    });
  }
});

export default router;
