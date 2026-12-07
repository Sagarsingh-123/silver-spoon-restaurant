import Order from "../models/Order.js";
import Reservation from "../models/Reservation.js";
import Event from "../models/Event.js";
import Review from "../models/Review.js";

// Get Analytics Dashboard Data
export const getAnalytics = async (req, res) => {
  try {
    // Total orders
    const totalOrders = await Order.countDocuments();

    // Paid orders
    const paidOrders = await Order.countDocuments({
      paymentStatus: "Paid",
    });

    // Total revenue from paid orders only
    const revenueResult = await Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const totalRevenue =
      revenueResult.length > 0
        ? revenueResult[0].totalRevenue
        : 0;

    // Total reservations
    const totalReservations =
      await Reservation.countDocuments();

    // Total event enquiries
    const totalEvents = await Event.countDocuments();

    // Total customers (unique phone numbers from orders)
    const customerResult = await Order.aggregate([
      {
        $match: {
          customerPhone: {
            $exists: true,
            $ne: "",
          },
        },
      },
      {
        $group: {
          _id: "$customerPhone",
        },
      },
      {
        $count: "totalCustomers",
      },
    ]);

    const totalCustomers =
      customerResult.length > 0
        ? customerResult[0].totalCustomers
        : 0;

    // Total reviews
    const totalReviews = await Review.countDocuments();

    // Monthly revenue for current year
    const currentYear = new Date().getFullYear();

    const monthlySales = await Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
          createdAt: {
            $gte: new Date(`${currentYear}-01-01T00:00:00.000Z`),
            $lt: new Date(`${currentYear + 1}-01-01T00:00:00.000Z`),
          },
        },
      },
      {
        $group: {
          _id: {
            month: {
              $month: "$createdAt",
            },
          },
          revenue: {
            $sum: "$totalAmount",
          },
          orders: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.month": 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        totalOrders,
        paidOrders,
        totalRevenue,
        totalCustomers,
        totalReservations,
        totalEvents,
        totalReviews,
        monthlySales,
      },
    });
  } catch (error) {
    console.error("Analytics Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch analytics data",
      error: error.message,
    });
  }
};