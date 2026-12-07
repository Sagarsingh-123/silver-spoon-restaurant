import { randomBytes, createHash } from "node:crypto";

import Customer from "../models/Customer.js";
import Order from "../models/Order.js";

import {
  sendCustomerPasswordSetupEmail,
} from "../config/mailer.js";

// Get registered customers and customers from previous orders
export const getCustomers = async (req, res) => {
  try {
    const registeredCustomers = await Customer.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .lean();

    const customersMap = new Map();

    registeredCustomers.forEach((customer) => {
      const key = `customer_${customer._id}`;

      customersMap.set(key, {
        _id: customer._id,
        customerId: customer._id,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        totalOrders: 0,
        totalSpent: 0,
        orders: [],
        accountType: "Registered",
        passwordSet: customer.isPasswordSet !== false,
        createdAt: customer.createdAt,
      });
    });

    orders.forEach((order) => {
      const email = (order.customerEmail || "").trim().toLowerCase();
      const phone = (order.customerPhone || "").trim();

      let customerKey = null;

      if (order.customerId) {
        const idKey = `customer_${order.customerId}`;

        if (customersMap.has(idKey)) {
          customerKey = idKey;
        }
      }

      if (!customerKey && email) {
        for (const [key, customer] of customersMap.entries()) {
          if (
            customer.customerEmail &&
            customer.customerEmail.toLowerCase() === email
          ) {
            customerKey = key;
            break;
          }
        }
      }

      if (!customerKey && phone) {
        for (const [key, customer] of customersMap.entries()) {
          if (customer.customerPhone === phone) {
            customerKey = key;
            break;
          }
        }
      }

      if (!customerKey) {
        customerKey = `legacy_${email || phone || order._id}`;

        if (!customersMap.has(customerKey)) {
          customersMap.set(customerKey, {
            _id: customerKey,
            customerId: null,
            customerName: order.customerName || "Guest Customer",
            customerPhone: phone,
            customerEmail: email,
            totalOrders: 0,
            totalSpent: 0,
            orders: [],
            accountType: "Guest",
            passwordSet: false,
            createdAt: order.createdAt,
          });
        }
      }

      const customer = customersMap.get(customerKey);

      customer.totalOrders += 1;

      if (order.paymentStatus === "Paid") {
        customer.totalSpent += Number(order.totalAmount || 0);
      }

      customer.orders.push(order);
    });

    const customers = Array.from(customersMap.values()).sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    return res.status(200).json(customers);
  } catch (error) {
    console.error("Get customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch customers",
    });
  }
};

// Admin creates customer account and sends password setup invitation
export const createCustomer = async (req, res) => {
  let customer;

  try {
    const { name, email, phone } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, email and phone are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingCustomer = await Customer.findOne({
      email: normalizedEmail,
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "A customer account with this email already exists.",
      });
    }

    const rawToken = randomBytes(32).toString("hex");

    const hashedToken = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");

    const setupUrl = `${frontendUrl}/#customer-set-password/${rawToken}`;

    customer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      isPasswordSet: false,
      passwordSetupToken: hashedToken,
      passwordSetupExpires: new Date(Date.now() + 60 * 60 * 1000),
    });

    await sendCustomerPasswordSetupEmail(customer, setupUrl);

    return res.status(201).json({
      success: true,
      message: "Customer account created. Password setup invitation has been emailed.",
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        passwordSet: false,
        createdAt: customer.createdAt,
      },
    });
  } catch (error) {
    console.error("Create customer error:", error);

    // Remove the newly created account if invitation email fails
    if (customer?._id) {
      try {
        await Customer.findByIdAndDelete(customer._id);
      } catch (deleteError) {
        console.error("Customer rollback error:", deleteError);
      }
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create customer or send invitation email. Please check email configuration.",
    });
  }
};