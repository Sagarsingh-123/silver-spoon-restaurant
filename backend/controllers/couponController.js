
import Coupon from "../models/Coupon.js";

// CREATE COUPON (ADMIN)
export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      expiryDate,
      usageLimit,
    } = req.body;

    if (
      !code ||
      !discountType ||
      !discountValue ||
      !expiryDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required coupon fields.",
      });
    }

    if (!["percentage", "fixed"].includes(discountType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount type.",
      });
    }

    if (
      Number(discountValue) <= 0 ||
      (discountType === "percentage" &&
        Number(discountValue) > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid discount value.",
      });
    }

    if (new Date(expiryDate) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be in the future.",
      });
    }

    const existingCoupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    });

    if (existingCoupon) {
      return res.status(409).json({
        success: false,
        message: "Coupon code already exists.",
      });
    }

    const coupon = await Coupon.create({
      code,
      discountType,
      discountValue: Number(discountValue),
      maxDiscount:
        maxDiscount !== "" && maxDiscount != null
          ? Number(maxDiscount)
          : null,
      minOrderAmount: Number(minOrderAmount || 0),
      expiryDate,
      usageLimit: Number(usageLimit || 100),
    });

    res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL COUPONS (ADMIN)
export const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE COUPON (ADMIN)
export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    const allowedFields = [
      "discountType",
      "discountValue",
      "maxDiscount",
      "minOrderAmount",
      "expiryDate",
      "usageLimit",
      "isActive",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        coupon[field] = req.body[field];
      }
    });

    if (
      !["percentage", "fixed"].includes(coupon.discountType) ||
      Number(coupon.discountValue) <= 0 ||
      (coupon.discountType === "percentage" &&
        Number(coupon.discountValue) > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon discount details.",
      });
    }

    await coupon.save();

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      coupon,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE COUPON (ADMIN)
export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(
      req.params.id
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Coupon deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// APPLY / VALIDATE COUPON (CUSTOMER)
export const applyCoupon = async (req, res) => {
  try {
    const { code, orderAmount } = req.body;

    const amount = Number(orderAmount);

    if (!code || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid coupon code and order amount.",
      });
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    });

    if (!coupon || !coupon.isActive) {
      return res.status(404).json({
        success: false,
        message: "Invalid or inactive coupon.",
      });
    }

    if (new Date(coupon.expiryDate) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "This coupon has expired.",
      });
    }

    if (coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        success: false,
        message: "Coupon usage limit reached.",
      });
    }

    if (amount < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ₹${coupon.minOrderAmount}.`,
      });
    }

    let discount = 0;

    if (coupon.discountType === "percentage") {
      discount = (amount * coupon.discountValue) / 100;

      if (coupon.maxDiscount != null) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else {
      discount = coupon.discountValue;
    }

    discount = Math.min(discount, amount);
    discount = Math.round(discount * 100) / 100;

    res.status(200).json({
      success: true,
      message: "Coupon applied successfully.",
      couponCode: coupon.code,
      discount,
      finalAmount: Math.round((amount - discount) * 100) / 100,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
