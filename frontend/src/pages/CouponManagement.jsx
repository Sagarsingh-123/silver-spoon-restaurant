
import { useEffect, useState } from "react";
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  TicketPercent,
} from "lucide-react";
import AdminNavigation from "../components/AdminNavigation.jsx";
import "./CouponManagement.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/coupons";

const emptyForm = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  maxDiscount: "",
  minOrderAmount: "0",
  expiryDate: "",
  usageLimit: "100",
  isActive: true,
};

function CouponManagement() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${sessionStorage.getItem("adminToken") || ""}`,
  });

  const loadCoupons = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        headers: getHeaders(),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Coupons load nahi ho paye.");
      }

      const couponList = Array.isArray(result)
        ? result
        : result.coupons || result.data || [];

      setCoupons(Array.isArray(couponList) ? couponList : []);
    } catch (err) {
      setError(err.message || "Coupons load nahi ho paye.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (coupon) => {
    setEditingId(coupon._id);

    setForm({
      code: coupon.code || "",
      discountType: coupon.discountType || "percentage",
      discountValue: coupon.discountValue ?? "",
      maxDiscount: coupon.maxDiscount ?? "",
      minOrderAmount: coupon.minOrderAmount ?? "0",
      expiryDate: coupon.expiryDate
        ? new Date(coupon.expiryDate).toISOString().slice(0, 10)
        : "",
      usageLimit: coupon.usageLimit ?? "100",
      isActive: coupon.isActive ?? true,
    });

    setMessage("");
    setError("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscount:
          form.discountType === "percentage" && form.maxDiscount !== ""
            ? Number(form.maxDiscount)
            : null,
        minOrderAmount: Number(form.minOrderAmount || 0),
        expiryDate: form.expiryDate,
        usageLimit: Number(form.usageLimit || 100),
        isActive: form.isActive,
      };

      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Coupon save nahi ho paya.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setMessage(
        editingId
          ? "Coupon successfully update ho gaya."
          : "New coupon successfully create ho gaya."
      );

      await loadCoupons();
    } catch (err) {
      setError(err.message || "Coupon save nahi ho paya.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Kya aap sach mein ye coupon delete karna chahte hain?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Coupon delete nahi ho paya.");
      }

      setMessage("Coupon successfully delete ho gaya.");
      await loadCoupons();
    } catch (err) {
      setError(err.message || "Coupon delete nahi ho paya.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="admin-dashboard coupon-dashboard">
      <aside className="admin-sidebar">
        <h2>Silver Spoon</h2>
        <p className="admin-label">ADMIN PANEL</p>

        <nav className="admin-nav">
          <a href="#admin">Dashboard</a>
          <a href="#admin/menu">Menu Management</a>
          <a href="#admin/orders">Orders</a>
          <a href="#admin/reservations">Reservations</a>
          <a href="#admin/events">Event Enquiries</a>
          <a href="#admin/customers">Customers</a>
          <a href="#admin/reviews">Reviews</a>
          <a href="#admin/coupons" className="active">Coupon Management</a>
          <a href="#admin/analytics">Analytics</a>
          <a href="#admin/settings">Settings</a>
        </nav>

        <a href="/" className="admin-back">
          ← Back to Website
        </a>
      </aside>

      <main className="admin-main coupon-main">
        <AdminNavigation />

        <div className="coupon-page-header">
          <div>
            <p className="admin-label">OFFERS & DISCOUNTS</p>
            <h1>Coupon Management</h1>
            <p>Create and manage restaurant discount coupons.</p>
          </div>

          <button className="coupon-add-btn" onClick={openCreateForm}>
            <Plus size={18} />
            Create Coupon
          </button>
        </div>

        {message && <div className="coupon-success">{message}</div>}
        {error && <div className="coupon-error">{error}</div>}

        <div className="coupon-summary">
          <div className="coupon-summary-icon">
            <TicketPercent size={25} />
          </div>
          <div>
            <p>Total Coupons</p>
            <h2>{coupons.length}</h2>
          </div>
        </div>

        <div className="coupon-table-card">
          <div className="coupon-table-heading">
            <h2>All Coupons</h2>
            <button
              className="coupon-refresh-btn"
              onClick={loadCoupons}
              disabled={loading}
              title="Refresh coupons"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="coupon-loading">Loading coupons...</p>
          ) : coupons.length === 0 ? (
            <div className="coupon-empty">
              <Tag size={38} />
              <h3>No Coupons Found</h3>
              <p>Create your first discount coupon.</p>
            </div>
          ) : (
            <div className="coupon-table-wrapper">
              <table className="coupon-table">
                <thead>
                  <tr>
                    <th>Coupon Code</th>
                    <th>Discount</th>
                    <th>Min. Order</th>
                    <th>Expiry Date</th>
                    <th>Usage</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {coupons.map((coupon) => (
                    <tr key={coupon._id}>
                      <td>
                        <strong className="coupon-code">
                          {coupon.code}
                        </strong>
                      </td>

                      <td>
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}%`
                          : `₹${coupon.discountValue}`}
                      </td>

                      <td>₹{coupon.minOrderAmount || 0}</td>
                      <td>{formatDate(coupon.expiryDate)}</td>

                      <td>
                        {coupon.usedCount || 0} / {coupon.usageLimit}
                      </td>

                      <td>
                        <span
                          className={
                            coupon.isActive
                              ? "coupon-status active"
                              : "coupon-status inactive"
                          }
                        >
                          {coupon.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="coupon-actions">
                          <button
                            className="coupon-edit-btn"
                            onClick={() => openEditForm(coupon)}
                            title="Edit coupon"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="coupon-delete-btn"
                            onClick={() => handleDelete(coupon._id)}
                            title="Delete coupon"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showForm && (
          <div className="coupon-modal-overlay">
            <div className="coupon-modal">
              <div className="coupon-modal-header">
                <div>
                  <h2>{editingId ? "Edit Coupon" : "Create New Coupon"}</h2>
                  <p>Enter coupon details below.</p>
                </div>

                <button
                  className="coupon-close-btn"
                  onClick={() => setShowForm(false)}
                  type="button"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="coupon-form-grid">
                  <div className="coupon-form-group">
                    <label>Coupon Code *</label>
                    <input
                      type="text"
                      name="code"
                      value={form.code}
                      onChange={handleChange}
                      placeholder="e.g. WELCOME20"
                      required
                    />
                  </div>

                  <div className="coupon-form-group">
                    <label>Discount Type *</label>
                    <select
                      name="discountType"
                      value={form.discountType}
                      onChange={handleChange}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>

                  <div className="coupon-form-group">
                    <label>Discount Value *</label>
                    <input
                      type="number"
                      name="discountValue"
                      value={form.discountValue}
                      onChange={handleChange}
                      placeholder="Enter discount"
                      min="1"
                      required
                    />
                  </div>

                  {form.discountType === "percentage" && (
                    <div className="coupon-form-group">
                      <label>Maximum Discount (₹)</label>
                      <input
                        type="number"
                        name="maxDiscount"
                        value={form.maxDiscount}
                        onChange={handleChange}
                        placeholder="Optional"
                        min="1"
                      />
                    </div>
                  )}

                  <div className="coupon-form-group">
                    <label>Minimum Order Amount (₹)</label>
                    <input
                      type="number"
                      name="minOrderAmount"
                      value={form.minOrderAmount}
                      onChange={handleChange}
                      min="0"
                    />
                  </div>

                  <div className="coupon-form-group">
                    <label>Expiry Date *</label>
                    <input
                      type="date"
                      name="expiryDate"
                      value={form.expiryDate}
                      onChange={handleChange}
                      min={new Date().toISOString().slice(0, 10)}
                      required
                    />
                  </div>

                  <div className="coupon-form-group">
                    <label>Usage Limit</label>
                    <input
                      type="number"
                      name="usageLimit"
                      value={form.usageLimit}
                      onChange={handleChange}
                      min="1"
                    />
                  </div>

                  <div className="coupon-form-group coupon-checkbox-group">
                    <label>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={form.isActive}
                        onChange={handleChange}
                      />
                      Coupon Active
                    </label>
                  </div>
                </div>

                <div className="coupon-form-actions">
                  <button
                    type="button"
                    className="coupon-cancel-btn"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="coupon-save-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Update Coupon"
                      : "Create Coupon"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default CouponManagement;
