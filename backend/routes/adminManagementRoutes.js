
import express from "express";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "crypto";

import Admin, { ADMIN_MODULES } from "../models/Admin.js";
import AdminOwnership from "../models/AdminOwnership.js";

import protectAdmin, {
  requireOwnerOrDeveloper,
  requireOwner,
} from "../middleware/authMiddleware.js";

import {
  sendAdminInvitationEmail,
  sendOwnershipTransferEmail,
} from "../config/adminMailer.js";

import { getOwnershipState } from "../utils/ownership.js";

const router = express.Router();

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const hashToken = (token) =>
  createHash("sha256").update(token).digest("hex");

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173")
    .replace(/\/+$/, "");

const getAdminId = (admin) =>
  String(admin.id || admin._id);

const isValidObjectId = (id) =>
  /^[a-f\d]{24}$/i.test(String(id || ""));

const getOwnership = () =>
  AdminOwnership.findOne({ key: "primary" })
    .select("+transferTokenHash");

const isOwnerId = async (adminId) => {
  const ownership = await getOwnershipState();

  return Boolean(
    ownership &&
    String(ownership.ownerId) === String(adminId)
  );
};

const invalidateAdminSessions = async (admin) => {
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  await admin.save();
};

// GET: List admin accounts
router.get(
  "/",
  protectAdmin,
  requireOwnerOrDeveloper,
  async (req, res) => {
    try {
      const ownership = await getOwnershipState();

      const admins = await Admin.find()
        .select(
          "name email accountType permissions isActive isPasswordSet createdAt"
        )
        .sort({ createdAt: -1 });

      const result = admins.map((admin) => {
        const isOwner =
          ownership &&
          String(ownership.ownerId) === String(admin._id);

        const isDeveloper =
          !isOwner && admin.accountType === "developer";

        return {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          accountType: isOwner
            ? "owner"
            : isDeveloper
              ? "developer"
              : "staff",
          permissions:
            isOwner || isDeveloper
              ? ADMIN_MODULES
              : admin.permissions || [],
          isActive: admin.isActive !== false,
          isPasswordSet: admin.isPasswordSet !== false,
          createdAt: admin.createdAt,
        };
      });

      return res.json({
        success: true,
        admins: result,
      });
    } catch (error) {
      console.error("Fetch admins error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch admin accounts",
      });
    }
  }
);

// POST: Invite Developer or Staff
router.post(
  "/",
  protectAdmin,
  requireOwnerOrDeveloper,
  async (req, res) => {
    let createdAdmin = null;

    try {
      const {
        name,
        email,
        accountType = "staff",
        permissions = [],
      } = req.body;

      const normalizedName = String(name || "").trim();
      const normalizedEmail = normalizeEmail(email);

      if (!normalizedName || !normalizedEmail) {
        return res.status(400).json({
          success: false,
          message: "Name and email are required",
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
      }

      if (!["developer", "staff"].includes(accountType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin account type",
        });
      }

      if (accountType === "developer" && !req.admin.isOwner) {
        return res.status(403).json({
          success: false,
          message: "Only Owner can invite a Developer",
        });
      }

      if (!Array.isArray(permissions)) {
        return res.status(400).json({
          success: false,
          message: "Permissions must be an array",
        });
      }

      const uniquePermissions = [...new Set(permissions)];

      if (
        uniquePermissions.some(
          (permission) => !ADMIN_MODULES.includes(permission)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more selected permissions are invalid",
        });
      }

      const existingAdmin = await Admin.findOne({
        email: normalizedEmail,
      });

      if (existingAdmin) {
        return res.status(409).json({
          success: false,
          message: "An admin account with this email already exists",
        });
      }

      const setupToken = randomBytes(32).toString("hex");
      const temporaryPassword = randomBytes(32).toString("hex");

      createdAdmin = await Admin.create({
        name: normalizedName,
        email: normalizedEmail,
        password: await bcrypt.hash(temporaryPassword, 12),
        role: "admin",
        accountType,
        permissions:
          accountType === "staff" ? uniquePermissions : [],
        isActive: true,
        isPasswordSet: false,
        passwordSetupTokenHash: hashToken(setupToken),
        passwordSetupExpires: new Date(Date.now() + 60 * 60 * 1000),
      });

      const setupUrl =
        `${getFrontendUrl()}/#admin-set-password/${setupToken}`;

      await sendAdminInvitationEmail(createdAdmin, setupUrl);

      return res.status(201).json({
        success: true,
        message: `${accountType === "developer" ? "Developer" : "Staff"} invitation sent successfully`,
      });
    } catch (error) {
      console.error("Create admin error:", error);

      if (createdAdmin?._id) {
        await Admin.findByIdAndDelete(createdAdmin._id).catch(
          () => {}
        );
      }

      return res.status(500).json({
        success: false,
        message: "Unable to send admin invitation",
      });
    }
  }
);

// POST: Set password using invitation token
router.post("/set-password", async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Invitation token and password are required",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters long",
      });
    }

    const admin = await Admin.findOne({
      passwordSetupTokenHash: hashToken(token),
      passwordSetupExpires: { $gt: new Date() },
      isPasswordSet: false,
      isActive: { $ne: false },
    }).select("+password +passwordSetupTokenHash +passwordSetupExpires");

    if (!admin) {
      return res.status(400).json({
        success: false,
        message: "Invitation link is invalid or expired",
      });
    }

    admin.password = await bcrypt.hash(password, 12);
    admin.isPasswordSet = true;
    admin.passwordSetupTokenHash = null;
    admin.passwordSetupExpires = null;
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;

    await admin.save();

    return res.json({
      success: true,
      message: "Admin account activated successfully. You can now login.",
    });
  } catch (error) {
    console.error("Set admin password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to activate admin account",
    });
  }
});

// POST: Current Owner sends ownership invitation to an activated Developer.
// Client must first receive an admin invitation and set a password.
router.post(
  "/ownership/request",
  protectAdmin,
  requireOwner,
  async (req, res) => {
    try {
      const { developerId, password } = req.body;

      if (!isValidObjectId(developerId) || !password) {
        return res.status(400).json({
          success: false,
          message: "Select a Developer and enter your current password",
        });
      }

      const currentOwner = await Admin.findById(
        req.admin.id
      ).select("+password");

      if (
        !currentOwner ||
        !(await bcrypt.compare(password, currentOwner.password))
      ) {
        return res.status(401).json({
          success: false,
          message: "Current Owner password is incorrect",
        });
      }

      const ownership = await getOwnershipState();

      if (
        !ownership ||
        String(ownership.ownerId) !== String(currentOwner._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "Only the current Owner can transfer ownership",
        });
      }

      const target = await Admin.findById(developerId);

      if (
        !target ||
        String(target._id) === String(currentOwner._id) ||
        target.accountType !== "developer" ||
        target.isActive === false ||
        target.isPasswordSet === false
      ) {
        return res.status(400).json({
          success: false,
          message: "Select an active, activated Developer account",
        });
      }

      const rawToken = randomBytes(32).toString("hex");

      ownership.pendingOwnerId = target._id;
      ownership.transferTokenHash = hashToken(rawToken);
      ownership.transferExpiresAt = new Date(
        Date.now() + 30 * 60 * 1000
      );
      ownership.transferInitiatedBy = currentOwner._id;

      await ownership.save();

      const acceptUrl =
        `${getFrontendUrl()}/#accept-ownership/${rawToken}`;

      try {
        await sendOwnershipTransferEmail(
          target,
          acceptUrl,
          currentOwner.name
        );
      } catch (mailError) {
        ownership.pendingOwnerId = null;
        ownership.transferTokenHash = null;
        ownership.transferExpiresAt = null;
        ownership.transferInitiatedBy = null;
        await ownership.save();

        throw mailError;
      }

      return res.json({
        success: true,
        message: `Ownership invitation sent to ${target.email}. Link expires in 30 minutes.`,
      });
    } catch (error) {
      console.error("Ownership request error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to initiate ownership transfer",
      });
    }
  }
);

// POST: Accept ownership invitation
router.post("/ownership/accept", async (req, res) => {
  try {
    const { token } = req.body;

    if (!token || typeof token !== "string") {
      return res.status(400).json({
        success: false,
        message: "Ownership confirmation token is required",
      });
    }

    const ownership = await getOwnership();

    if (
      !ownership ||
      !ownership.pendingOwnerId ||
      !ownership.transferTokenHash ||
      !ownership.transferExpiresAt ||
      ownership.transferExpiresAt.getTime() <= Date.now() ||
      ownership.transferTokenHash !== hashToken(token)
    ) {
      return res.status(400).json({
        success: false,
        message: "Ownership link is invalid, expired or already used",
      });
    }

    const previousOwnerId = ownership.ownerId;
    const newOwnerId = ownership.pendingOwnerId;

    const newOwner = await Admin.findById(newOwnerId);
    const previousOwner = await Admin.findById(previousOwnerId);

    if (
      !newOwner ||
      !previousOwner ||
      newOwner.accountType !== "developer" ||
      newOwner.isActive === false ||
      newOwner.isPasswordSet === false
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected account is no longer eligible",
      });
    }

    // Atomically consume the invitation and change ownership.
    const result = await AdminOwnership.updateOne(
      {
        _id: ownership._id,
        ownerId: previousOwnerId,
        pendingOwnerId: newOwnerId,
        transferTokenHash: hashToken(token),
        transferExpiresAt: { $gt: new Date() },
      },
      {
        $set: {
          ownerId: newOwnerId,
          pendingOwnerId: null,
          transferTokenHash: null,
          transferExpiresAt: null,
          transferInitiatedBy: null,
        },
      }
    );

    if (result.modifiedCount !== 1) {
      return res.status(409).json({
        success: false,
        message: "Ownership invitation has already been used or expired",
      });
    }

    // Previous Owner becomes Developer; new Owner is no longer Developer.
    previousOwner.accountType = "developer";
    previousOwner.permissions = [];
    previousOwner.tokenVersion = (previousOwner.tokenVersion || 0) + 1;

    newOwner.accountType = "developer";
    newOwner.permissions = [];
    newOwner.tokenVersion = (newOwner.tokenVersion || 0) + 1;

    await Promise.all([
      previousOwner.save(),
      newOwner.save(),
    ]);

    return res.json({
      success: true,
      message: "Ownership transferred successfully. Please login again.",
    });
  } catch (error) {
    console.error("Ownership acceptance error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete ownership transfer",
    });
  }
});

// PATCH: Promote Staff to Developer or demote Developer to Staff.
// Only Owner can change roles.
router.patch(
  "/:id/role",
  protectAdmin,
  requireOwner,
  async (req, res) => {
    try {
      const { accountType, permissions = [] } = req.body;
      const targetId = req.params.id;

      if (!isValidObjectId(targetId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID",
        });
      }

      if (!["developer", "staff"].includes(accountType)) {
        return res.status(400).json({
          success: false,
          message: "Role must be developer or staff",
        });
      }

      if (!Array.isArray(permissions)) {
        return res.status(400).json({
          success: false,
          message: "Permissions must be an array",
        });
      }

      const uniquePermissions = [...new Set(permissions)];

      if (
        uniquePermissions.some(
          (permission) => !ADMIN_MODULES.includes(permission)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid module permission",
        });
      }

      const target = await Admin.findById(targetId);

      if (!target) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      if (String(target._id) === String(req.admin.id)) {
        return res.status(400).json({
          success: false,
          message: "You cannot change your own role",
        });
      }

      if (await isOwnerId(target._id)) {
        return res.status(403).json({
          success: false,
          message: "Owner role cannot be changed here",
        });
      }

      if (target.isActive === false) {
        return res.status(400).json({
          success: false,
          message: "Activate this account before changing its role",
        });
      }

      target.accountType = accountType;
      target.permissions =
        accountType === "staff" ? uniquePermissions : [];

      await invalidateAdminSessions(target);

      return res.json({
        success: true,
        message:
          accountType === "developer"
            ? "Staff promoted to Developer successfully"
            : "Developer demoted to Staff successfully",
      });
    } catch (error) {
      console.error("Change admin role error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to change admin role",
      });
    }
  }
);

// PATCH: Update Staff module permissions
router.patch(
  "/:id/permissions",
  protectAdmin,
  requireOwnerOrDeveloper,
  async (req, res) => {
    try {
      const { permissions } = req.body;

      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID",
        });
      }

      if (!Array.isArray(permissions)) {
        return res.status(400).json({
          success: false,
          message: "Permissions must be an array",
        });
      }

      const uniquePermissions = [...new Set(permissions)];

      if (
        uniquePermissions.some(
          (permission) => !ADMIN_MODULES.includes(permission)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid module permission",
        });
      }

      const target = await Admin.findById(req.params.id);

      if (!target) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      if (
        String(target._id) === String(req.admin.id) ||
        await isOwnerId(target._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot change this account's permissions",
        });
      }

      if (
        target.accountType !== "staff" ||
        (req.admin.isDeveloper && target.accountType !== "staff")
      ) {
        return res.status(403).json({
          success: false,
          message: "Only Staff permissions can be updated",
        });
      }

      target.permissions = uniquePermissions;
      await invalidateAdminSessions(target);

      return res.json({
        success: true,
        message: "Staff permissions updated successfully",
      });
    } catch (error) {
      console.error("Update permissions error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update Staff permissions",
      });
    }
  }
);

// PATCH: Activate or revoke admin access
router.patch(
  "/:id/access",
  protectAdmin,
  requireOwnerOrDeveloper,
  async (req, res) => {
    try {
      const { isActive } = req.body;

      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID",
        });
      }

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      const target = await Admin.findById(req.params.id);

      if (!target) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      if (
        String(target._id) === String(req.admin.id) ||
        await isOwnerId(target._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot change this account's access",
        });
      }

      if (
        req.admin.isDeveloper &&
        target.accountType !== "staff"
      ) {
        return res.status(403).json({
          success: false,
          message: "Developer can manage Staff accounts only",
        });
      }

      target.isActive = isActive;
      await invalidateAdminSessions(target);

      return res.json({
        success: true,
        message: isActive
          ? "Admin access activated successfully"
          : "Admin access revoked successfully",
      });
    } catch (error) {
      console.error("Change access error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update admin access",
      });
    }
  }
);

// DELETE: Permanently delete admin login account.
// Related orders/reservations/business records are not deleted.
router.delete(
  "/:id",
  protectAdmin,
  requireOwnerOrDeveloper,
  async (req, res) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID",
        });
      }

      const target = await Admin.findById(req.params.id);

      if (!target) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      if (
        String(target._id) === String(req.admin.id) ||
        await isOwnerId(target._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot delete your own or the Owner account",
        });
      }

      if (
        req.admin.isDeveloper &&
        target.accountType !== "staff"
      ) {
        return res.status(403).json({
          success: false,
          message: "Developer can delete Staff accounts only",
        });
      }

      await Admin.findByIdAndDelete(target._id);

      return res.json({
        success: true,
        message: "Admin account deleted. Business records remain preserved.",
      });
    } catch (error) {
      console.error("Delete admin error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete admin account",
      });
    }
  }
);

export default router;
