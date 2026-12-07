import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { getOwnershipState } from "../utils/ownership.js";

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

const protectAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required",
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

    if (decoded.role !== "admin" || !decoded.id) {
      return res.status(403).json({
        success: false,
        message: "Admin access only",
      });
    }

    const admin = await Admin.findById(decoded.id).select(
      "_id name email role accountType permissions isActive"
    );

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin account not found",
      });
    }

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your admin access has been revoked",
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

    req.admin = {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      role: "admin",
      accountType,
      isOwner,
      isDeveloper,
      isStaff: !isOwner && !isDeveloper,
      permissions:
        isOwner || isDeveloper
          ? [...ADMIN_MODULES]
          : admin.permissions || [],
    };

    return next();
  } catch (error) {
    console.error("Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired admin session",
    });
  }
};

export const requireModule = (moduleName) => {
  return (req, res, next) => {
    if (!ADMIN_MODULES.includes(moduleName)) {
      return res.status(500).json({
        success: false,
        message: "Invalid admin module configuration",
      });
    }

    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required",
      });
    }

    if (
      req.admin.isOwner ||
      req.admin.isDeveloper ||
      req.admin.permissions.includes(moduleName)
    ) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `You do not have permission to access ${moduleName}`,
    });
  };
};

export const requireOwnerOrDeveloper = (req, res, next) => {
  if (req.admin?.isOwner || req.admin?.isDeveloper) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Owner or Developer access required",
  });
};

export const requireOwner = (req, res, next) => {
  if (req.admin?.isOwner) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Owner access required",
  });
};

export default protectAdmin;