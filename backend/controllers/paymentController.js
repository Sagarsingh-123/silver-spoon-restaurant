
import Razorpay from "razorpay";
import crypto from "crypto";

import Order from "../models/Order.js";
import Menu from "../models/Menu.js";
import Coupon from "../models/Coupon.js";
import Admin from "../models/Admin.js";
import Settings from "../models/Settings.js";

import { decryptPaymentSecret } from "../utils/paymentEncryption.js";
import { sendOrderNotification } from "../config/mailer.js";

// Get Razorpay credentials from encrypted database settings
const getGatewayConfiguration = async () => {
  const settings = await Settings.findOne().select(
    "+paymentGateway.encryptedKeySecret"
  );

  const gateway = settings?.paymentGateway;

  if (
    !gateway?.enabled ||
    !gateway?.keyId ||
    !gateway?.encryptedKeySecret
  ) {
    throw new Error("Online payments are currently unavailable");
  }

  const keySecret = decryptPaymentSecret(
    gateway.encryptedKeySecret
  );

  if (!keySecret) {
    throw new Error("Payment gateway credentials are incomplete");
  }

  return {
    keyId: gateway.keyId,
    keySecret,
    mode: gateway.mode || "test",
  };
};

// Create Razorpay instance
const createRazorpayInstance = (configuration) => {
  return new Razorpay({
    key_id: configuration.keyId,
    key_secret: configuration.keySecret,
  });
};

// Calculate coupon discount on server
const calculateCouponDiscount = (coupon, subtotalAmount) => {
  let discount = 0;

  if (coupon.discountType === "percentage") {
    discount =
      (subtotalAmount * coupon.discountValue) / 100;

    if (coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = coupon.discountValue;
  }

  return Math.min(
    Math.round(discount * 100) / 100,
    subtotalAmount
  );
};

// Validate and reserve coupon
const reserveCoupon = async (couponCode, subtotalAmount) => {
  if (!couponCode || !couponCode.trim()) {
    return {
      couponCode: "",
      discountAmount: 0,
      couponId: null,
    };
  }

  const normalizedCode = couponCode.trim().toUpperCase();

  const coupon = await Coupon.findOne({
    code: normalizedCode,
  });

  if (!coupon) {
    throw new Error("Invalid coupon code");
  }

  const now = new Date();

  if (!coupon.isActive) {
    throw new Error("This coupon is inactive");
  }

  if (!coupon.expiryDate || coupon.expiryDate <= now) {
    throw new Error("This coupon has expired");
  }

  if (coupon.usedCount >= coupon.usageLimit) {
    throw new Error("Coupon usage limit has been reached");
  }

  if (subtotalAmount < coupon.minOrderAmount) {
    throw new Error(
      `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}`
    );
  }

  const discountAmount = calculateCouponDiscount(
    coupon,
    subtotalAmount
  );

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
    throw new Error(
      "Coupon is no longer available. Please try again."
    );
  }

  return {
    couponCode: reservedCoupon.code,
    discountAmount,
    couponId: reservedCoupon._id,
  };
};

// Release reserved coupon usage
const releaseReservedCoupon = async (order) => {
  if (!order?.couponUsageReserved || !order.couponCode) {
    return;
  }

  try {
    await Coupon.updateOne(
      {
        code: order.couponCode,
        usedCount: { $gt: 0 },
      },
      {
        $inc: { usedCount: -1 },
      }
    );

    order.couponUsageReserved = false;
    await order.save();
  } catch (error) {
    console.error(
      "Coupon reservation release failed:",
      error.message
    );
  }
};

// PUBLIC: Get payment gateway availability
export const getPaymentConfiguration = async (req, res) => {
  try {
    const settings = await Settings.findOne();

    const gateway = settings?.paymentGateway;

    const enabled = Boolean(
      gateway?.enabled && gateway?.keyId
    );

    return res.status(200).json({
      success: true,
      onlinePaymentEnabled: enabled,
      provider: enabled ? "razorpay" : null,
      keyId: enabled ? gateway.keyId : "",
      mode: enabled ? gateway.mode : null,
    });
  } catch (error) {
    console.error("Payment configuration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check payment availability",
    });
  }
};

// CREATE RAZORPAY PAYMENT ORDER
export const createPaymentOrder = async (req, res) => {
  let restaurantOrder = null;
  let reservedCouponId = null;

  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      items,
      orderType,
      couponCode,
    } = req.body;

    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      typeof customerPhone !== "string" ||
      !customerPhone.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer details and items are required",
      });
    }

    if (!["Dine-in", "Takeaway", "Delivery"].includes(orderType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order type",
      });
    }

    const configuration = await getGatewayConfiguration();

    const razorpay = createRazorpayInstance(configuration);

    const verifiedItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);

      if (
        typeof item.name !== "string" ||
        !item.name.trim() ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid cart item",
        });
      }

      const menuItem = await Menu.findOne({
        name: item.name.trim(),
        isAvailable: true,
      });

      if (!menuItem) {
        return res.status(400).json({
          success: false,
          message: `${item.name} is unavailable`,
        });
      }

      const price = Number(menuItem.price);

      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid price for ${menuItem.name}`,
        });
      }

      verifiedItems.push({
        name: menuItem.name,
        price,
        quantity,
      });
    }

    const subtotalAmount = Math.round(
      verifiedItems.reduce(
        (total, item) =>
          total + item.price * item.quantity,
        0
      ) * 100
    ) / 100;

    if (
      !Number.isFinite(subtotalAmount) ||
      subtotalAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order amount",
      });
    }

    // Server-side coupon validation
    const coupon = await reserveCoupon(
      couponCode,
      subtotalAmount
    );

    reservedCouponId = coupon.couponId;

    const totalAmount = Math.max(
      0,
      Math.round(
        (subtotalAmount - coupon.discountAmount) * 100
      ) / 100
    );

    if (totalAmount <= 0) {
      throw new Error(
        "Online payment amount must be greater than zero"
      );
    }

    // Save restaurant order
    restaurantOrder = await Order.create({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim().toLowerCase() || "",
      customerId: req.customer?.id || null,
      items: verifiedItems,
      subtotalAmount,
      couponCode: coupon.couponCode,
      discountAmount: coupon.discountAmount,
      totalAmount,
      orderType,
      orderStatus: "Pending",
      paymentStatus: "Pending",
      paymentMethod: "Razorpay",
      couponUsageReserved: Boolean(reservedCouponId),
    });

    // Create Razorpay order
    const gatewayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: `ss_${restaurantOrder._id}`,
    });

    restaurantOrder.razorpayOrderId = gatewayOrder.id;

    await restaurantOrder.save();

    reservedCouponId = null;

    return res.status(201).json({
      success: true,
      order: gatewayOrder,
      restaurantOrderId: restaurantOrder._id,
      amount: totalAmount,
      keyId: configuration.keyId,
      currency: "INR",
      restaurantName: "Silver Spoon Restaurant",
    });
  } catch (error) {
    console.error("Create payment order error:", error.message);

    if (restaurantOrder) {
      await releaseReservedCoupon(restaurantOrder);

      if (!restaurantOrder.razorpayOrderId) {
        try {
          await Order.findByIdAndDelete(restaurantOrder._id);
        } catch (deleteError) {
          console.error(
            "Pending order cleanup failed:",
            deleteError.message
          );
        }
      }
    } else if (reservedCouponId) {
      try {
        await Coupon.updateOne(
          {
            _id: reservedCouponId,
            usedCount: { $gt: 0 },
          },
          {
            $inc: { usedCount: -1 },
          }
        );
      } catch (rollbackError) {
        console.error(
          "Coupon rollback failed:",
          rollbackError.message
        );
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to create payment order",
    });
  }
};

// VERIFY RAZORPAY PAYMENT
export const verifyPayment = async (req, res) => {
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

    const restaurantOrder = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
      paymentMethod: "Razorpay",
    });

    if (!restaurantOrder) {
      return res.status(404).json({
        success: false,
        message: "Restaurant order not found",
      });
    }

    // Prevent duplicate verification
    if (restaurantOrder.paymentStatus === "Paid") {
      return res.status(200).json({
        success: true,
        message: "Payment already verified",
        restaurantOrderId: restaurantOrder._id,
      });
    }

    const configuration = await getGatewayConfiguration();

    // Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac("sha256", configuration.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!/^[a-fA-F0-9]{64}$/.test(razorpay_signature)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    const received = Buffer.from(razorpay_signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Verify payment directly with Razorpay
    const razorpay = createRazorpayInstance(configuration);

    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== Math.round(restaurantOrder.totalAmount * 100) ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment is not confirmed",
      });
    }

    restaurantOrder.paymentStatus = "Paid";
    restaurantOrder.razorpayPaymentId = razorpay_payment_id;
    restaurantOrder.couponUsageReserved = false;

    await restaurantOrder.save();

    // Send Admin notification
    try {
      const admin = await Admin.findOne();

      if (admin?.email) {
        await sendOrderNotification(
          restaurantOrder,
          admin.email
        );

        console.log("Admin payment notification email sent.");
      }
    } catch (emailError) {
      console.error(
        "Payment notification email failed:",
        emailError.message
      );
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      restaurantOrderId: restaurantOrder._id,
    });
  } catch (error) {
    console.error("Payment verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Payment verification failed",
    });
  }
};

// HANDLE PAYMENT FAILURE
export const handlePaymentFailure = async (req, res) => {
  try {
    const { razorpay_order_id } = req.body;

    if (!razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Razorpay order ID is required",
      });
    }

    const order = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
      paymentMethod: "Razorpay",
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(400).json({
        success: false,
        message: "This order has already been paid",
      });
    }

    await releaseReservedCoupon(order);

    return res.status(200).json({
      success: true,
      message: "Payment failure recorded",
    });
  } catch (error) {
    console.error("Payment failure handler error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process payment failure",
    });
  }
};
