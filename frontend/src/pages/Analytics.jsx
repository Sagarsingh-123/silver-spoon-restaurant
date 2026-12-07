import { useEffect, useState } from "react";
import {
  ShoppingBag,
  IndianRupee,
  Users,
  CalendarDays,
  PartyPopper,
  Star,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

import { fetchAnalytics } from "../services/analyticsService.js";
import AdminNavigation from "../components/AdminNavigation.jsx";
import "./Analytics.css";

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAnalytics();
      setAnalytics(data);
    } catch (err) {
      setError(err.message || "Unable to load analytics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const cards = analytics
    ? [
        {
          title: "Total Orders",
          value: analytics.totalOrders,
          icon: ShoppingBag,
          color: "blue",
        },
        {
          title: "Total Revenue",
          value: `₹${Number(analytics.totalRevenue || 0).toLocaleString("en-IN")}`,
          icon: IndianRupee,
          color: "green",
        },
        {
          title: "Paid Orders",
          value: analytics.paidOrders,
          icon: TrendingUp,
          color: "purple",
        },
        {
          title: "Total Customers",
          value: analytics.totalCustomers,
          icon: Users,
          color: "orange",
        },
        {
          title: "Reservations",
          value: analytics.totalReservations,
          icon: CalendarDays,
          color: "pink",
        },
        {
          title: "Event Enquiries",
          value: analytics.totalEvents,
          icon: PartyPopper,
          color: "gold",
        },
        {
          title: "Total Reviews",
          value: analytics.totalReviews,
          icon: Star,
          color: "red",
        },
      ]
    : [];

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr",
    "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec",
  ];

  const monthlySales = analytics?.monthlySales || [];

  const maxRevenue = Math.max(
    ...monthlySales.map((item) => item.revenue || 0),
    1
  );

  return (
    <div className="analytics-page">

      <AdminNavigation />

      <div className="analytics-container">

        <div className="analytics-header">
          <div>
            <span className="analytics-tag">
              RESTAURANT PERFORMANCE
            </span>

            <h1>Analytics Dashboard</h1>

            <p>
              Track your restaurant's business performance.
            </p>
          </div>

          <button
            className="analytics-refresh-btn"
            onClick={loadAnalytics}
            disabled={loading}
          >
            <RefreshCw size={17} />
            {loading ? "Loading..." : "Refresh Data"}
          </button>
        </div>

        {loading ? (
          <div className="analytics-message">
            Loading analytics data...
          </div>
        ) : error ? (
          <div className="analytics-error">
            <p>{error}</p>
            <button onClick={loadAnalytics}>
              Try Again
            </button>
          </div>
        ) : (
          <>
            <div className="analytics-cards">

              {cards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    className="analytics-card"
                    key={card.title}
                  >
                    <div className={`analytics-icon ${card.color}`}>
                      <Icon size={23} />
                    </div>

                    <div className="analytics-card-info">
                      <p>{card.title}</p>
                      <h2>{card.value}</h2>
                    </div>
                  </div>
                );
              })}

            </div>

            <div className="analytics-chart-section">

              <div className="analytics-chart-header">
                <div>
                  <h2>Monthly Revenue</h2>
                  <p>
                    Paid order revenue for {new Date().getFullYear()}
                  </p>
                </div>
              </div>

              {monthlySales.length === 0 ? (
                <div className="analytics-empty">
                  No paid order revenue available yet.
                </div>
              ) : (
                <div className="analytics-chart">

                  {monthNames.map((month, index) => {
                    const monthData = monthlySales.find(
                      (item) => item._id.month === index + 1
                    );

                    const revenue = monthData?.revenue || 0;

                    const height =
                      revenue > 0
                        ? Math.max((revenue / maxRevenue) * 100, 5)
                        : 0;

                    return (
                      <div
                        className="analytics-bar-group"
                        key={month}
                      >
                        <div className="analytics-bar-area">
                          {revenue > 0 && (
                            <span className="analytics-bar-value">
                              ₹{revenue.toLocaleString("en-IN")}
                            </span>
                          )}

                          <div
                            className="analytics-bar"
                            style={{ height: `${height}%` }}
                            title={`₹${revenue.toLocaleString("en-IN")}`}
                          />
                        </div>

                        <span className="analytics-month">
                          {month}
                        </span>
                      </div>
                    );
                  })}

                </div>
              )}

            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default Analytics;