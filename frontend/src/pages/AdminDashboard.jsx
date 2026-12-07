
import { useEffect, useState } from "react";

import { fetchMenuItems } from "../services/menuService.js";
import { fetchAnalytics } from "../services/analyticsService.js";

import AdminNavigation from "../components/AdminNavigation.jsx";

import "./AdminDashboard.css";

const MODULES = [
  {
    key: "menu",
    label: "Menu Management",
    path: "#admin/menu",
  },
  {
    key: "orders",
    label: "Orders",
    path: "#admin/orders",
  },
  {
    key: "reservations",
    label: "Reservations",
    path: "#admin/reservations",
  },
  {
    key: "tables",
    label: "Table Management",
    path: "#admin/tables",
  },
  {
    key: "events",
    label: "Event Enquiries",
    path: "#admin/events",
  },
  {
    key: "customers",
    label: "Customers",
    path: "#admin/customers",
  },
  {
    key: "reviews",
    label: "Reviews",
    path: "#admin/reviews",
  },
  {
    key: "coupons",
    label: "Coupon Management",
    path: "#admin/coupons",
  },
  {
    key: "analytics",
    label: "Analytics",
    path: "#admin/analytics",
  },
  {
    key: "settings",
    label: "Settings",
    path: "#admin/settings",
  },
];

function getAdminDetails() {
  try {
    return JSON.parse(
      sessionStorage.getItem("adminDetails") || "{}"
    );
  } catch {
    return {};
  }
}

function AdminDashboard() {
  const adminDetails = getAdminDetails();

  const isOwner =
    adminDetails?.isOwner === true ||
    adminDetails?.accountType === "owner";

  const isDeveloper =
    adminDetails?.isDeveloper === true ||
    adminDetails?.accountType === "developer";

  const isStaff = !isOwner && !isDeveloper;

  const permissions = Array.isArray(adminDetails?.permissions)
    ? adminDetails.permissions
    : [];

  const accountLabel = isOwner
    ? "Owner"
    : isDeveloper
    ? "Developer"
    : "Staff";

  const hasModuleAccess = (module) => {
    return (
      isOwner ||
      isDeveloper ||
      permissions.includes(module)
    );
  };

  const [menuCount, setMenuCount] = useState(0);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const tasks = [];

        // Load menu data only when permitted
        if (hasModuleAccess("menu")) {
          tasks.push(
            fetchMenuItems().then((items) => ({
              type: "menu",
              value: items,
            }))
          );
        }

        // Load analytics only when permitted
        if (hasModuleAccess("analytics")) {
          tasks.push(
            fetchAnalytics().then((data) => ({
              type: "analytics",
              value: data,
            }))
          );
        }

        const results = await Promise.all(tasks);

        if (cancelled) return;

        results.forEach((result) => {
          if (result.type === "menu") {
            setMenuCount(
              Array.isArray(result.value)
                ? result.value.length
                : 0
            );
          }

          if (result.type === "analytics") {
            setAnalytics(result.value);
          }
        });
      } catch (err) {
        console.error("Dashboard Error:", err);

        if (!cancelled) {
          setError("Dashboard data load nahi ho paya.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = [];

  if (hasModuleAccess("menu")) {
    stats.push({
      title: "Total Menu Items",
      value: menuCount,
    });
  }

  if (hasModuleAccess("analytics")) {
    stats.push(
      {
        title: "Total Orders",
        value: analytics?.totalOrders ?? 0,
      },
      {
        title: "Total Reservations",
        value: analytics?.totalReservations ?? 0,
      },
      {
        title: "Total Customers",
        value: analytics?.totalCustomers ?? 0,
      },
      {
        title: "Event Enquiries",
        value: analytics?.totalEvents ?? 0,
      },
      {
        title: "Total Revenue",
        value: `₹${Number(
          analytics?.totalRevenue ?? 0
        ).toLocaleString("en-IN")}`,
      }
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <h2>Silver Spoon</h2>

        <p className="admin-label">
          {accountLabel.toUpperCase()} PANEL
        </p>

        <nav className="admin-nav">
          <a href="#admin" className="active">
            Dashboard
          </a>

          {MODULES.filter((module) =>
            hasModuleAccess(module.key)
          ).map((module) => (
            <a
              href={module.path}
              key={module.key}
            >
              {module.label}
            </a>
          ))}

          {/* Owner and Developer only */}
          {(isOwner || isDeveloper) && (
            <a href="#admin/manage">
              Admin Management
            </a>
          )}
        </nav>

        <a href="/" className="admin-back">
          ← Back to Website
        </a>
      </aside>

      {/* Main Dashboard */}
      <main className="admin-main">
        <AdminNavigation />

        <div className="admin-header">
          <div>
            <p className="admin-label">
              OVERVIEW
            </p>

            <h1>Dashboard</h1>

            <p>
              Welcome to Silver Spoon Restaurant Admin Panel.
            </p>

            <p>
              Logged in as:{" "}
              <strong>{accountLabel}</strong>
            </p>

            {isStaff && (
              <p className="admin-permission-note">
                You can access only the modules assigned
                to your account.
              </p>
            )}
          </div>
        </div>

        {/* Dashboard Statistics */}
        {loading ? (
          <p>Loading dashboard data...</p>
        ) : error ? (
          <p className="error-message">
            {error}
          </p>
        ) : stats.length > 0 ? (
          <div className="admin-stats">
            {stats.map((stat) => (
              <div
                className="admin-stat-card"
                key={stat.title}
              >
                <h3>{stat.title}</h3>
                <h2>{stat.value}</h2>
              </div>
            ))}
          </div>
        ) : (
          <div className="admin-content-card">
            <h2>Welcome to your Dashboard</h2>

            <p>
              Your account is active. Open an assigned
              module from the sidebar to get started.
            </p>
          </div>
        )}

        {/* Overview */}
        <div className="admin-content-card">
          <h2>Restaurant Overview</h2>

          <p>
            {isStaff
              ? "Your dashboard displays only the modules assigned by the Owner or Developer."
              : "Manage your restaurant operations from the sidebar."}
          </p>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
