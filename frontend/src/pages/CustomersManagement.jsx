import { useEffect, useState } from "react";

import {
  Users,
  Phone,
  Mail,
  ShoppingBag,
  IndianRupee,
  RefreshCw,
  Search,
  UserPlus,
  X,
  User,
} from "lucide-react";

import {
  fetchCustomers,
  createCustomer,
} from "../services/customerService.js";

import AdminNavigation from "../components/AdminNavigation.jsx";
import "./CustomersManagement.css";

const initialForm = {
  name: "",
  email: "",
  phone: "",
};

function CustomersManagement() {
  const [customers, setCustomers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err.message || "Unable to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();

    setCreating(true);
    setFormMessage("");
    setFormError("");

    try {
      const result = await createCustomer({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
      });

      setFormMessage(
        result.message ||
          "Customer created. Password setup invitation has been emailed."
      );

      setFormData(initialForm);

      await loadCustomers();

      setTimeout(() => {
        setShowCreateForm(false);
        setFormMessage("");
      }, 2500);
    } catch (err) {
      setFormError(err.message || "Unable to create customer.");
    } finally {
      setCreating(false);
    }
  };

  const totalOrders = customers.reduce(
    (total, customer) => total + Number(customer.totalOrders || 0),
    0
  );

  const totalSpent = customers.reduce(
    (total, customer) => total + Number(customer.totalSpent || 0),
    0
  );

  const filteredCustomers = customers.filter((customer) => {
    const value = search.toLowerCase();

    return (
      customer.customerName?.toLowerCase().includes(value) ||
      customer.customerPhone?.includes(search) ||
      customer.customerEmail?.toLowerCase().includes(value)
    );
  });

  return (
    <div className="customers-management">
      <AdminNavigation />

      <div className="customers-header">
        <div>
          <span className="customers-tag">SILVER SPOON ADMIN</span>
          <h1>Customers Management</h1>
          <p>View and manage your restaurant customers</p>
        </div>

        <div className="customers-header-actions">
          <button
            className="customers-create-btn"
            onClick={() => {
              setShowCreateForm(true);
              setFormMessage("");
              setFormError("");
            }}
          >
            <UserPlus size={17} />
            Add Customer
          </button>

          <button
            className="customers-refresh-btn"
            onClick={loadCustomers}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div className="customer-form-overlay">
          <div className="customer-create-card">
            <div className="customer-form-header">
              <div>
                <span className="customers-tag">NEW ACCOUNT</span>
                <h2>Create Customer</h2>
                <p>Add a new customer to Silver Spoon</p>
              </div>

              <button
                type="button"
                className="customer-form-close"
                onClick={() => {
                  setShowCreateForm(false);
                  setFormData(initialForm);
                  setFormError("");
                  setFormMessage("");
                }}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer}>
              <label>Full Name</label>
              <div className="customer-form-input">
                <User size={18} />
                <input
                  type="text"
                  name="name"
                  placeholder="Enter customer name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <label>Email Address</label>
              <div className="customer-form-input">
                <Mail size={18} />
                <input
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <label>Phone Number</label>
              <div className="customer-form-input">
                <Phone size={18} />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <p className="customer-invitation-note">
                <Mail size={16} />
                A password setup invitation will be sent to the customer's
                email address. The link will be valid for 1 hour.
              </p>

              {formError && (
                <p className="customer-form-error">{formError}</p>
              )}

              {formMessage && (
                <p className="customer-form-success">{formMessage}</p>
              )}

              <button
                type="submit"
                className="customer-create-submit"
                disabled={creating}
              >
                {creating ? "Creating Account..." : "Create & Send Invitation"}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="customers-stats">
        <div className="customer-stat-card">
          <Users size={25} />
          <div>
            <span>Total Customers</span>
            <h2>{customers.length}</h2>
          </div>
        </div>

        <div className="customer-stat-card">
          <ShoppingBag size={25} />
          <div>
            <span>Total Orders</span>
            <h2>{totalOrders}</h2>
          </div>
        </div>

        <div className="customer-stat-card">
          <IndianRupee size={25} />
          <div>
            <span>Total Paid Amount</span>
            <h2>₹{totalSpent.toLocaleString("en-IN")}</h2>
          </div>
        </div>
      </div>

      <div className="customers-toolbar">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search by customer name, phone or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="customers-message">Loading customers...</p>
      ) : error ? (
        <div className="customers-error">
          <p>{error}</p>
          <button onClick={loadCustomers}>Try Again</button>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="customers-empty">
          <Users size={42} />
          <h3>No Customers Found</h3>
          <p>
            Registered accounts and customers from previous orders
            will appear here.
          </p>
        </div>
      ) : (
        <div className="customers-table-wrapper">
          <table className="customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact Details</th>
                <th>Account Type</th>
                <th>Password Status</th>
                <th>Total Orders</th>
                <th>Total Paid</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer._id}>
                  <td>
                    <strong>{customer.customerName}</strong>
                  </td>

                  <td>
                    <span className="customer-contact">
                      <Phone size={14} />
                      {customer.customerPhone || "Not available"}
                    </span>

                    {customer.customerEmail && (
                      <span className="customer-contact">
                        <Mail size={14} />
                        {customer.customerEmail}
                      </span>
                    )}
                  </td>

                  <td>
                    <span
                      className={`customer-account-type ${
                        customer.accountType === "Registered"
                          ? "registered"
                          : "guest"
                      }`}
                    >
                      {customer.accountType || "Guest"}
                    </span>
                  </td>

                  <td>
                    {customer.accountType === "Registered" ? (
                      <span
                        className={`customer-account-type ${
                          customer.passwordSet ? "registered" : "guest"
                        }`}
                      >
                        {customer.passwordSet ? "Set" : "Invitation Pending"}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td>
                    <span className="customer-order-count">
                      {customer.totalOrders || 0}
                    </span>
                  </td>

                  <td>
                    <strong>
                      ₹
                      {Number(customer.totalSpent || 0).toLocaleString(
                        "en-IN"
                      )}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CustomersManagement;