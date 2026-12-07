// backend/controllers/orderController.js

import Order from "../models/Order.js";
import Admin from "../models/Admin.js";
import Coupon from "../models/Coupon.js";

import {
  sendOrderNotification,
  sendCustomerOrderStatusNotification,
  sendReviewInvitationEmail,
} from "../config/mailer.js";

// Admin: Get all orders
export const getOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// Customer: Get only logged-in customer's orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      customerId: req.customer.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your orders",
    });
  }
};

// Create new order with secure coupon validation
export const createOrder = async (req, res) => {
  let reservedCouponId = null;

  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      orderType,
      items,
      couponCode,
    } = req.body;

    // Basic validation
    if (!customerName || !customerPhone) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    // Calculate subtotal from order items
    const subtotalAmount = items.reduce((total, item) => {
      const price = Number(item.price);
      const quantity = Number(item.quantity);

      if (
        !Number.isFinite(price) ||
        !Number.isFinite(quantity) ||
        price < 0 ||
        quantity < 1
      ) {
        throw new Error("Invalid item price or quantity.");
      }

      return total + price * quantity;
    }, 0);

    let discountAmount = 0;
    let finalAmount = subtotalAmount;
    let appliedCouponCode = "";

    // Validate and reserve coupon usage
    if (couponCode && couponCode.trim()) {
      const normalizedCode = couponCode.trim().toUpperCase();

      const coupon = await Coupon.findOne({
        code: normalizedCode,
      });

      if (!coupon) {
        return res.status(400).json({
          success: false,
          message: "Invalid coupon code.",
        });
      }

      const now = new Date();

      if (!coupon.isActive) {
        return res.status(400).json({
          success: false,
          message: "This coupon is inactive.",
        });
      }

      if (coupon.expiryDate <= now) {
        return res.status(400).json({
          success: false,
          message: "This coupon has expired.",
        });
      }

      if (coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({
          success: false,
          message: "Coupon usage limit has been reached.",
        });
      }

      if (subtotalAmount < coupon.minOrderAmount) {
        return res.status(400).json({
          success: false,
          message: `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}.`,
        });
      }

      // Calculate discount on the server
      if (coupon.discountType === "percentage") {
        discountAmount =
          (subtotalAmount * coupon.discountValue) / 100;

        if (coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
          discountAmount = Math.min(
            discountAmount,
            coupon.maxDiscount
          );
        }
      } else {
        discountAmount = coupon.discountValue;
      }

      discountAmount = Math.min(
        Math.round(discountAmount * 100) / 100,
        subtotalAmount
      );

      finalAmount = Math.max(
        0,
        Math.round((subtotalAmount - discountAmount) * 100) / 100
      );

      // Atomically reserve one coupon use
      const reservedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: coupon._id,
          isActive: true,
          expiryDate: { $gt: now },
          usedCount: { $lt: coupon.usageLimit },
          minOrderAmount: { $lte: subtotalAmount },
        },
        {
          $inc: { usedCount: 1 },
        },
        {
          new: true,
        }
      );

      if (!reservedCoupon) {
        return res.status(400).json({
          success: false,
          message: "Coupon is no longer available. Please try again.",
        });
      }

      reservedCouponId = reservedCoupon._id;
      appliedCouponCode = reservedCoupon.code;
    }

    // Create order using server-calculated amounts
    const order = await Order.create({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim().toLowerCase() || "",
      customerId: req.customer?.id || null,
      orderType: orderType || "Dine-in",
      items: items.map((item) => ({
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
      })),
      subtotalAmount,
      couponCode: appliedCouponCode,
      discountAmount,
      totalAmount: finalAmount,
      orderStatus: "Pending",
      paymentStatus: "Pending",
    });

    // Order saved successfully; keep coupon usage reserved
    reservedCouponId = null;

    // Send notification to Admin
    try {
      const admin = await Admin.findOne();

      if (admin?.email) {
        await sendOrderNotification(order, admin.email);
        console.log("New order notification email sent successfully.");
      } else {
        console.log("Admin email not found.");
      }
    } catch (emailError) {
      console.error("Admin notification failed:", emailError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    // Roll back coupon usage if order creation failed
    if (reservedCouponId) {
      try {
        await Coupon.updateOne(
          { _id: reservedCouponId, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } }
        );
      } catch (rollbackError) {
        console.error(
          "Coupon usage rollback failed:",
          rollbackError.message
        );
      }
    }

    console.error("Create order error:", error);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Admin: Update order and notify customer
export const updateOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    const oldStatus = order.orderStatus;

    // Protect internal review email tracking field
    const updates = { ...req.body };
    delete updates.reviewInvitationSentAt;

    Object.assign(order, updates);
    await order.save();

    // Send Socket.IO and normal status email only when status changes
    if (
      req.body.orderStatus &&
      req.body.orderStatus !== oldStatus
    ) {
      // Real-time Socket.IO notification
      const io = req.app.get("io");

      if (io && order.customerId) {
        io.to(`order-${order._id}`).emit("order-status-updated", {
          orderId: order._id.toString(),
          orderStatus: order.orderStatus,
          updatedAt: order.updatedAt,
        });

        console.log("Live order status update sent to customer.");
      }

      // Customer order status email
      if (order.customerEmail) {
        try {
          await sendCustomerOrderStatusNotification(order);
          console.log("Customer order status email sent successfully.");
        } catch (emailError) {
          console.error(
            "Customer notification failed:",
            emailError.message
          );
        }
      } else {
        console.log("Customer email not provided. Notification skipped.");
      }
    }

    // Review invitation: send only when order first becomes Delivered
    if (
      order.orderStatus === "Delivered" &&
      oldStatus !== "Delivered" &&
      !order.reviewInvitationSentAt &&
      order.customerEmail
    ) {
      const frontendUrl = (
        process.env.FRONTEND_URL || "http://localhost:5173"
      ).replace(/\/+$/, "");

      const reviewUrl = `${frontendUrl}/#reviews`;

      try {
        await sendReviewInvitationEmail(order, reviewUrl);

        // Save timestamp only after email is sent successfully
        order.reviewInvitationSentAt = new Date();
        await order.save();

        console.log("Review invitation email sent successfully.");
      } catch (emailError) {
        console.error(
          "Review invitation email failed:",
          emailError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order error:", error);

    return res.status(400).json({
      message: error.message,
    });
  }
};

// Admin: Delete order
export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    return res.status(200).json({
      message: "Order deleted successfully",
    });
  } catch (error) {
    console.error("Delete order error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};