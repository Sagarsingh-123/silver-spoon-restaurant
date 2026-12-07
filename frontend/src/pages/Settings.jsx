
import { useEffect, useState } from "react";
import {
  fetchSettings,
  updateSettings,
  fetchPaymentGatewaySettings,
  updatePaymentGatewaySettings,
} from "../services/settingsService.js";
import AdminNavigation from "../components/AdminNavigation.jsx";
import "./Settings.css";

const getAdminDetails = () => {
  try {
    return JSON.parse(sessionStorage.getItem("adminDetails") || "{}");
  } catch {
    return {};
  }
};

function Settings() {
  const adminDetails = getAdminDetails();

  const isOwner =
    adminDetails?.isOwner === true ||
    adminDetails?.accountType?.toLowerCase() === "owner" ||
    adminDetails?.role?.toLowerCase() === "owner";

  const [formData, setFormData] = useState({
    restaurantName: "",
    phone: "",
    email: "",
    address: "",
    openingHours: "",
    currency: "INR",
    websiteEnabled: true,
  });

  const [gatewayData, setGatewayData] = useState({
    enabled: false,
    mode: "test",
    keyId: "",
    keySecret: "",
    webhookSecret: "",
    hasKeySecret: false,
    hasWebhookSecret: false,
    clearWebhookSecret: false,
  });

  const [loading, setLoading] = useState(true);
  const [gatewayLoading, setGatewayLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gatewaySaving, setGatewaySaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [gatewayMessage, setGatewayMessage] = useState("");
  const [gatewayError, setGatewayError] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await fetchSettings();
        setFormData(data);
      } catch (err) {
        setError(err.message || "Unable to load settings");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  useEffect(() => {
    if (!isOwner) return;

    const loadGatewaySettings = async () => {
      try {
        setGatewayLoading(true);

        const data = await fetchPaymentGatewaySettings();

        setGatewayData({
          enabled: Boolean(data?.enabled),
          mode: data?.mode || "test",
          keyId: data?.keyId || "",
          keySecret: "",
          webhookSecret: "",
          hasKeySecret: Boolean(data?.hasKeySecret),
          hasWebhookSecret: Boolean(data?.hasWebhookSecret),
          clearWebhookSecret: false,
        });
      } catch (err) {
        setGatewayError(
          err.message || "Unable to load payment gateway settings"
        );
      } finally {
        setGatewayLoading(false);
      }
    };

    loadGatewaySettings();
  }, [isOwner]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleGatewayChange = (e) => {
    const { name, value, type, checked } = e.target;

    setGatewayData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const updatedSettings = await updateSettings(formData);
      setFormData(updatedSettings);
      setMessage("Restaurant settings saved successfully!");
    } catch (err) {
      setError(err.message || "Unable to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleGatewaySubmit = async (e) => {
    e.preventDefault();

    try {
      setGatewaySaving(true);
      setGatewayMessage("");
      setGatewayError("");

      const payload = {
        enabled: gatewayData.enabled,
        mode: gatewayData.mode,
        keyId: gatewayData.keyId.trim(),
        keySecret: gatewayData.keySecret.trim(),
        webhookSecret: gatewayData.webhookSecret.trim(),
        clearWebhookSecret: gatewayData.clearWebhookSecret,
      };

      const updated = await updatePaymentGatewaySettings(payload);

      setGatewayData({
        enabled: Boolean(updated?.enabled),
        mode: updated?.mode || "test",
        keyId: updated?.keyId || "",
        keySecret: "",
        webhookSecret: "",
        hasKeySecret: Boolean(updated?.hasKeySecret),
        hasWebhookSecret: Boolean(updated?.hasWebhookSecret),
        clearWebhookSecret: false,
      });

      setGatewayMessage(
        "Payment gateway settings saved successfully!"
      );
    } catch (err) {
      setGatewayError(
        err.message || "Unable to save payment gateway settings"
      );
    } finally {
      setGatewaySaving(false);
    }
  };

  if (loading) {
    return <div className="settings-page">Loading settings...</div>;
  }

  return (
    <div className="settings-page">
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
          <a href="#admin/analytics">Analytics</a>
          <a href="#admin/settings" className="active">
            Settings
          </a>
        </nav>

        <a href="/" className="admin-back">
          ← Back to Website
        </a>
      </aside>

      <main className="settings-main">
        <AdminNavigation />

        <div className="settings-header">
          <p className="admin-label">ADMIN PANEL</p>
          <h1>Restaurant Settings</h1>
          <p>Manage your restaurant information and preferences.</p>
        </div>

        {message && <p className="settings-success">{message}</p>}
        {error && <p className="settings-error">{error}</p>}

        <form className="settings-form" onSubmit={handleSubmit}>
          <h2>Restaurant Information</h2>

          <label>Restaurant Name</label>
          <input
            name="restaurantName"
            value={formData.restaurantName}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            name="phone"
            value={formData.phone}
            onChange={handleChange}
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
          />

          <label>Restaurant Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            rows="3"
          />

          <label>Opening Hours</label>
          <input
            name="openingHours"
            value={formData.openingHours}
            onChange={handleChange}
          />

          <label>Currency</label>
          <select
            name="currency"
            value={formData.currency}
            onChange={handleChange}
          >
            <option value="INR">Indian Rupee (INR)</option>
            <option value="USD">US Dollar (USD)</option>
          </select>

          <label className="website-toggle">
            <input
              type="checkbox"
              name="websiteEnabled"
              checked={formData.websiteEnabled}
              onChange={handleChange}
            />
            Website Enabled
          </label>

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>

        {isOwner && (
          <section className="settings-form payment-gateway-section">
            <h2>Razorpay Payment Gateway</h2>

            <p>
              Connect your own Razorpay account to accept online
              payments from restaurant customers.
            </p>

            {gatewayMessage && (
              <p className="settings-success">{gatewayMessage}</p>
            )}

            {gatewayError && (
              <p className="settings-error">{gatewayError}</p>
            )}

            {gatewayLoading ? (
              <p>Loading payment gateway settings...</p>
            ) : (
              <form onSubmit={handleGatewaySubmit}>
                <label className="website-toggle">
                  <input
                    type="checkbox"
                    name="enabled"
                    checked={gatewayData.enabled}
                    onChange={handleGatewayChange}
                  />
                  Enable Online Payments
                </label>

                <label>Razorpay Mode</label>
                <select
                  name="mode"
                  value={gatewayData.mode}
                  onChange={handleGatewayChange}
                >
                  <option value="test">Test Mode</option>
                  <option value="live">Live Mode</option>
                </select>

                <label>Razorpay Key ID</label>
                <input
                  type="text"
                  name="keyId"
                  value={gatewayData.keyId}
                  onChange={handleGatewayChange}
                  placeholder="Enter Razorpay Key ID"
                  required={gatewayData.enabled}
                />

                <label>Razorpay Key Secret</label>
                <input
                  type="password"
                  name="keySecret"
                  value={gatewayData.keySecret}
                  onChange={handleGatewayChange}
                  placeholder={
                    gatewayData.hasKeySecret
                      ? "Already saved. Enter only to replace it."
                      : "Enter Razorpay Key Secret"
                  }
                  autoComplete="new-password"
                  required={
                    gatewayData.enabled && !gatewayData.hasKeySecret
                  }
                />

                <p className="gateway-help">
                  {gatewayData.hasKeySecret
                    ? "A secret key is already securely saved. Leave blank to keep the existing key."
                    : "Your secret key will be encrypted before being stored."}
                </p>

                <label>Webhook Secret (Optional)</label>
                <input
                  type="password"
                  name="webhookSecret"
                  value={gatewayData.webhookSecret}
                  onChange={handleGatewayChange}
                  placeholder={
                    gatewayData.hasWebhookSecret
                      ? "Already saved. Enter only to replace it."
                      : "Enter Webhook Secret"
                  }
                  autoComplete="new-password"
                />

                {gatewayData.hasWebhookSecret && (
                  <label className="website-toggle">
                    <input
                      type="checkbox"
                      name="clearWebhookSecret"
                      checked={gatewayData.clearWebhookSecret}
                      onChange={handleGatewayChange}
                    />
                    Remove saved Webhook Secret
                  </label>
                )}

                <button type="submit" disabled={gatewaySaving}>
                  {gatewaySaving
                    ? "Saving Gateway..."
                    : "Save Payment Gateway"}
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default Settings;
