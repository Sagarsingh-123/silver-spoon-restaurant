import { useEffect, useState } from "react";
import {
  fetchOrders,
  updateOrder,
  deleteOrder,
} from "../services/orderService.js";
import AdminNavigation from "../components/AdminNavigation.jsx";
import "./OrdersManagement.css";

function OrdersManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await fetchOrders();
      setOrders(data);
      setError("");
    } catch (err) {
      setError("Orders load nahi ho paaye.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      setError("");
      setMessage("");

      await updateOrder(id, { orderStatus: status });
      setMessage("Order status updated successfully!");

      await loadOrders();
    } catch (err) {
      setError(err.message || "Status update failed.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this order?"
    );

    if (!confirmed) return;

    try {
      await deleteOrder(id);
      setMessage("Order deleted successfully!");
      setError("");
      await loadOrders();
    } catch (err) {
      setError(err.message || "Order delete failed.");
    }
  };

  return (
    <div className="orders-management">
      <AdminNavigation />

      <header className="om-header">
        <div>
          <span className="om-tag">RESTAURANT ADMIN</span>
          <h1>Orders Management</h1>
          <p>View, manage and track customer orders.</p>
        </div>
      </header>

      <section className="om-summary">
        <div className="om-summary-card">
          <span>Total Orders</span>
          <h2>{orders.length}</h2>
        </div>

        <div className="om-summary-card">
          <span>Pending</span>
          <h2>{orders.filter((o) => o.orderStatus === "Pending").length}</h2>
        </div>

        <div className="om-summary-card">
          <span>Preparing</span>
          <h2>{orders.filter((o) => o.orderStatus === "Preparing").length}</h2>
        </div>

        <div className="om-summary-card">
          <span>Delivered</span>
          <h2>{orders.filter((o) => o.orderStatus === "Delivered").length}</h2>
        </div>
      </section>

      {message && <div className="om-success">{message}</div>}
      {error && <div className="om-error">{error}</div>}

      <section className="om-list-section">
        <div className="om-list-heading">
          <h2>All Orders</h2>
          <span>{orders.length} orders</span>
        </div>

        {loading ? (
          <p>Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="om-empty">
            <span>🛍️</span>
            <h3>No Orders Yet</h3>
            <p>Customer orders will appear here.</p>
          </div>
        ) : (
          <div className="om-orders">
            {orders.map((order) => (
              <article className="om-order-card" key={order._id}>
                <div className="om-order-top">
                  <div>
                    <span className="om-order-label">ORDER ID</span>
                    <h3>#{order._id.slice(-6).toUpperCase()}</h3>
                  </div>

                  <span className={`om-status ${order.orderStatus?.toLowerCase()}`}>
                    {order.orderStatus}
                  </span>
                </div>

                <div className="om-customer">
                  <h3>{order.customerName}</h3>
                  <p>📞 {order.customerPhone}</p>
                  {order.customerEmail && (
                    <p>✉️ {order.customerEmail}</p>
                  )}
                </div>

                <div className="om-order-details">
                  <p><strong>Order Type:</strong> {order.orderType}</p>
                  <p><strong>Payment:</strong> {order.paymentStatus}</p>
                  <p>
                    <strong>Order Date:</strong>{" "}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="om-items-list">
                  <h4>Ordered Items</h4>

                  {order.items?.map((item, index) => (
                    <div className="om-item-row" key={index}>
                      <span>{item.name} × {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="om-total">
                  <span>Total Amount</span>
                  <strong>₹{order.totalAmount}</strong>
                </div>

                <div className="om-actions">
                  <div className="om-status-control">
                    <label>Update Status</label>
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        handleStatusChange(order._id, e.target.value)
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Ready">Ready</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <button
                    className="om-delete"
                    onClick={() => handleDelete(order._id)}
                  >
                    Delete Order
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default OrdersManagement;