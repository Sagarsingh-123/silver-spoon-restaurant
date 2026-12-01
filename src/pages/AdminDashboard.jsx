import { useEffect, useState } from "react";
import { fetchMenuItems } from "../services/menuService.js";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [menuCount, setMenuCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const items = await fetchMenuItems();
        setMenuCount(items.length);
      } catch (error) {
        console.error("Dashboard data error:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>
          Silver <span>Spoon</span>
        </h2>

        <p className="admin-label">MANAGEMENT</p>

        <nav className="admin-nav">
          <a href="#admin" className="active">
            Dashboard
          </a>

          <a href="#admin/menu">
            Menu Management
          </a>

          <a href="#admin/orders">
            Orders
          </a>

          <a href="#admin">
            Reservations
          </a>

          <a href="#admin">
            Events
          </a>

          <a href="#admin">
            Customers
          </a>

          <a href="#admin">
            Reviews
          </a>

          <a href="#admin">
            Analytics
          </a>

          <a href="#admin">
            Settings
          </a>
        </nav>

        <a href="/" className="admin-back">
          ← Back to Website
        </a>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p>Restaurant Management</p>
            <h1>Dashboard</h1>
          </div>

          <span className="admin-status">
            ● Restaurant Admin
          </span>
        </header>

        <section className="admin-welcome">
          <h2>Welcome to Silver Spoon!</h2>

          <p>
            Manage your restaurant, menu, orders and
            reservations from one place.
          </p>
        </section>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Menu Items</span>
            <h2>{loading ? "..." : menuCount}</h2>
          </div>

          <div className="admin-stat-card">
            <span>Total Orders</span>
            <h2>--</h2>
          </div>

          <div className="admin-stat-card">
            <span>Reservations</span>
            <h2>--</h2>
          </div>

          <div className="admin-stat-card">
            <span>Total Revenue</span>
            <h2>₹--</h2>
          </div>
        </section>

        <section className="admin-content-card">
          <h2>Management Overview</h2>

          <p>
            Your restaurant management modules will
            appear here.
          </p>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;