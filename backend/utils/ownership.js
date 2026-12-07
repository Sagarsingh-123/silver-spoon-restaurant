
import Admin from "../models/Admin.js";
import AdminOwnership from "../models/AdminOwnership.js";

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

export const getOwnershipState = async () => {
  // Find existing ownership using the unique key.
  let ownership = await AdminOwnership.findOne({
    key: "primary",
  });

  if (ownership) {
    return ownership;
  }

  // First-time bootstrap only.
  // Once ownership document exists, .env cannot override it.
  const ownerEmail = normalizeEmail(
    process.env.OWNER_ADMIN_EMAIL
  );

  if (!ownerEmail) {
    return null;
  }

  const initialOwner = await Admin.findOne({
    email: ownerEmail,
    isActive: { $ne: false },
    isPasswordSet: { $ne: false },
  });

  if (!initialOwner) {
    throw new Error(
      "Initial Owner account was not found. Check the existing Owner account before starting ownership setup."
    );
  }

  try {
    ownership = await AdminOwnership.create({
      key: "primary",
      ownerId: initialOwner._id,
    });

    return ownership;
  } catch (error) {
    // Another request may have initialized it simultaneously.
    if (error.code === 11000) {
      return AdminOwnership.findOne({
        key: "primary",
      });
    }

    throw error;
  }
};
