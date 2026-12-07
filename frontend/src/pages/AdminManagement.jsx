
import { useEffect, useState } from "react";
import {
  UserPlus,
  RefreshCw,
  ShieldCheck,
  Mail,
  ArrowLeft,
  Pencil,
  Save,
  X,
  Crown,
  Trash2,
  UserCog,
  UserMinus,
} from "lucide-react";

import AdminNavigation from "../components/AdminNavigation.jsx";
import "./AdminManagement.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/admin-management";

const AVAILABLE_MODULES = [
  { key: "menu", label: "Menu Management" },
  { key: "orders", label: "Orders" },
  { key: "reservations", label: "Reservations" },
  { key: "tables", label: "Table Management" },
  { key: "events", label: "Event Enquiries" },
  { key: "customers", label: "Customers" },
  { key: "reviews", label: "Reviews" },
  { key: "coupons", label: "Coupon Management" },
  { key: "analytics", label: "Analytics" },
  { key: "settings", label: "Settings" },
];

function getAdminDetails() {
  try {
    return JSON.parse(sessionStorage.getItem("adminDetails") || "{}");
  } catch {
    return {};
  }
}

function AdminManagement() {
  const adminDetails = getAdminDetails();

  const isOwner =
    adminDetails.isOwner === true ||
    adminDetails.accountType === "owner";

  const isDeveloper =
    adminDetails.isDeveloper === true ||
    adminDetails.accountType === "developer";

  const [admins, setAdmins] = useState([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [accountType, setAccountType] = useState("staff");
  const [permissions, setPermissions] = useState([]);

  const [editingAdminId, setEditingAdminId] = useState(null);
  const [editingPermissions, setEditingPermissions] = useState([]);
  const [editingRoleId, setEditingRoleId] = useState(null);
  const [rolePermissions, setRolePermissions] = useState([]);

  const [developerId, setDeveloperId] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transferSubmitting, setTransferSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
    "Content-Type": "application/json",
  });

  const loadAdmins = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load admins.");
      }

      setAdmins(Array.isArray(data.admins) ? data.admins : []);
    } catch (err) {
      setError(err.message || "Unable to load admin accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOwner || isDeveloper) {
      loadAdmins();
    } else {
      setLoading(false);
    }
  }, []);

  const togglePermission = (permission, setter) => {
    setter((previous) =>
      previous.includes(permission)
        ? previous.filter((item) => item !== permission)
        : [...previous, permission]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!name.trim() || !email.trim()) {
      setError("Name aur email dono fill karo.");
      return;
    }

    if (accountType === "staff" && permissions.length === 0) {
      setError("Staff ke liye kam se kam ek module select karo.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          accountType,
          permissions:
            accountType === "staff" ? permissions : [],
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Invitation failed.");
      }

      setMessage(data.message);
      setName("");
      setEmail("");
      setAccountType("staff");
      setPermissions([]);

      await loadAdmins();
    } catch (err) {
      setError(err.message || "Unable to send invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccessChange = async (admin, isActive) => {
    const action = isActive ? "activate" : "revoke";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${admin.name}'s access?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${admin.id}/access`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Access update failed.");
      }

      setMessage(data.message);
      await loadAdmins();
    } catch (err) {
      setError(err.message || "Unable to update access.");
    }
  };

  const startEditingPermissions = (admin) => {
    setEditingAdminId(admin.id);
    setEditingPermissions(admin.permissions || []);
    setEditingRoleId(null);
  };

  const savePermissions = async (admin) => {
    if (editingPermissions.length === 0) {
      setError("Staff ke liye kam se kam ek module select karo.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${admin.id}/permissions`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({
            permissions: editingPermissions,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Permission update failed.");
      }

      setMessage(data.message);
      setEditingAdminId(null);
      setEditingPermissions([]);

      await loadAdmins();
    } catch (err) {
      setError(err.message || "Unable to update permissions.");
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (admin, newRole) => {
    if (newRole === "staff" && rolePermissions.length === 0) {
      setError("Staff banane ke liye kam se kam ek module select karo.");
      return;
    }

    const action =
      newRole === "developer"
        ? "promote to Developer"
        : "demote to Staff";

    if (
      !window.confirm(
        `Are you sure you want to ${action}: ${admin.name}?`
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${admin.id}/role`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({
            accountType: newRole,
            permissions:
              newRole === "staff" ? rolePermissions : [],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Role change failed.");
      }

      setMessage(data.message);
      setEditingRoleId(null);
      setRolePermissions([]);

      await loadAdmins();
    } catch (err) {
      setError(err.message || "Unable to change role.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (admin) => {
    const confirmed = window.confirm(
      `Permanently delete ${admin.name} (${admin.email})?\n\nTheir admin login account will be deleted. Existing orders, reservations and business records will remain safe.\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${admin.id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Delete failed.");
      }

      setMessage(data.message);
      await loadAdmins();
    } catch (err) {
      setError(err.message || "Unable to delete account.");
    }
  };

  const handleOwnershipTransfer = async (e) => {
    e.preventDefault();

    if (!developerId || !ownerPassword) {
      setError("Developer select karo aur Owner password enter karo.");
      return;
    }

    const target = admins.find(
      (admin) => admin.id === developerId
    );

    if (!target) {
      setError("Selected Developer account nahi mila.");
      return;
    }

    if (
      !window.confirm(
        `Ownership ${target.name} (${target.email}) ko transfer karne ki invitation bhejni hai? Accept karne par woh Owner banenge aur tum Developer ban jaoge.`
      )
    ) {
      return;
    }

    try {
      setTransferSubmitting(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/ownership/request`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            developerId,
            password: ownerPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Ownership request failed.");
      }

      setMessage(data.message);
      setDeveloperId("");
      setOwnerPassword("");
    } catch (err) {
      setError(err.message || "Unable to send ownership invitation.");
    } finally {
      setTransferSubmitting(false);
    }
  };

  if (!isOwner && !isDeveloper) {
    return (
      <div className="admin-management-denied">
        <ShieldCheck size={45} />
        <h2>Access Restricted</h2>
        <p>
          Admin Management sirf Owner aur Developer access kar sakte hain.
        </p>
        <a href="#admin">Back to Dashboard</a>
      </div>
    );
  }

  const eligibleDevelopers = admins.filter(
    (admin) =>
      admin.accountType === "developer" &&
      admin.isActive !== false &&
      admin.isPasswordSet !== false
  );

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>Silver Spoon</h2>
        <p className="admin-label">
          {isOwner ? "OWNER PANEL" : "DEVELOPER PANEL"}
        </p>

        <AdminNavigation />

        <a href="/" className="admin-back">
          ← Back to Website
        </a>
      </aside>

      <main className="admin-main">
        <div className="admin-management-heading">
          <p className="admin-label">ACCESS CONTROL</p>
          <h1>Admin Management</h1>
          <p>Invite, promote, demote and manage admin accounts.</p>
        </div>

        {error && (
          <div className="admin-management-error">{error}</div>
        )}

        {message && (
          <div className="admin-management-success">{message}</div>
        )}

        {isOwner && (
          <section className="admin-management-card">
            <div className="admin-management-card-title">
              <Crown size={22} />
              <h2>Transfer Ownership to Client</h2>
            </div>

            <p>
              Client ka email pehle Developer invitation ke through
              register aur activate karo. Uske baad yahan se ownership
              invitation bhejo.
            </p>

            {eligibleDevelopers.length === 0 ? (
              <p>
                Abhi koi active Developer available nahi hai.
                Client ko pehle Developer invitation bhejo.
              </p>
            ) : (
              <form onSubmit={handleOwnershipTransfer}>
                <div className="admin-management-form-group">
                  <label>Select New Owner Account</label>
                  <select
                    value={developerId}
                    onChange={(e) => setDeveloperId(e.target.value)}
                    required
                  >
                    <option value="">Select Developer</option>
                    {eligibleDevelopers.map((developer) => (
                      <option key={developer.id} value={developer.id}>
                        {developer.name} ({developer.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-management-form-group">
                  <label>Confirm Your Owner Password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    required
                    placeholder="Current Owner password"
                  />
                </div>

                <button type="submit" disabled={transferSubmitting}>
                  <Crown size={17} />
                  {transferSubmitting
                    ? "Sending..."
                    : "Send Ownership Invitation"}
                </button>
              </form>
            )}
          </section>
        )}

        <section className="admin-management-card">
          <div className="admin-management-card-title">
            <UserPlus size={22} />
            <h2>Invite New Admin</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-management-form-group">
              <label>Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="admin-management-form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="admin-management-form-group">
              <label>Account Type</label>
              <select
                value={accountType}
                onChange={(e) => {
                  setAccountType(e.target.value);
                  setPermissions([]);
                }}
              >
                <option value="staff">Staff</option>
                {isOwner && (
                  <option value="developer">Developer</option>
                )}
              </select>
            </div>

            {accountType === "staff" && (
              <div className="admin-permission-box">
                <h3>Assign Staff Permissions</h3>
                <div className="admin-permission-grid">
                  {AVAILABLE_MODULES.map((module) => (
                    <label
                      key={module.key}
                      className="admin-permission-option"
                    >
                      <input
                        type="checkbox"
                        checked={permissions.includes(module.key)}
                        onChange={() =>
                          togglePermission(module.key, setPermissions)
                        }
                      />
                      <span>{module.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {accountType === "developer" && (
              <p className="admin-management-info">
                Developer ko all modules access milega. Developer
                sirf Staff accounts manage kar sakta hai.
              </p>
            )}

            <button type="submit" disabled={submitting}>
              <Mail size={18} />
              {submitting ? "Sending Invitation..." : "Send Invitation"}
            </button>
          </form>
        </section>

        <section className="admin-management-card">
          <div className="admin-management-list-heading">
            <div>
              <h2>Admin Accounts</h2>
              <p>Manage existing Owner, Developer and Staff accounts.</p>
            </div>

            <button
              type="button"
              className="admin-management-refresh"
              onClick={loadAdmins}
              disabled={loading}
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          {loading ? (
            <p>Loading admin accounts...</p>
          ) : admins.length === 0 ? (
            <p>No admin accounts found.</p>
          ) : (
            <div className="admin-management-table-wrapper">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Permissions</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {admins.map((admin) => {
                    const isStaff = admin.accountType === "staff";
                    const isDeveloperAccount =
                      admin.accountType === "developer";
                    const isAdminOwner =
                      admin.accountType === "owner";
                    const isPending = admin.isPasswordSet === false;
                    const isActive = admin.isActive !== false;

                    const canManage =
                      !isAdminOwner &&
                      (isOwner || (isDeveloper && isStaff));

                    const isEditing = editingAdminId === admin.id;
                    const isChangingRole = editingRoleId === admin.id;

                    return (
                      <tr key={admin.id}>
                        <td>{admin.name}</td>
                        <td>{admin.email}</td>

                        <td>
                          <strong>
                            {isAdminOwner
                              ? "Owner"
                              : isDeveloperAccount
                                ? "Developer"
                                : "Staff"}
                          </strong>
                        </td>

                        <td>
                          {isEditing ? (
                            <div className="admin-permission-box">
                              <div className="admin-permission-grid">
                                {AVAILABLE_MODULES.map((module) => (
                                  <label
                                    key={module.key}
                                    className="admin-permission-option"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={editingPermissions.includes(
                                        module.key
                                      )}
                                      onChange={() =>
                                        togglePermission(
                                          module.key,
                                          setEditingPermissions
                                        )
                                      }
                                    />
                                    <span>{module.label}</span>
                                  </label>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => savePermissions(admin)}
                                disabled={saving}
                              >
                                <Save size={15} />
                                Save
                              </button>

                              <button
                                type="button"
                                onClick={() => setEditingAdminId(null)}
                              >
                                <X size={15} />
                                Cancel
                              </button>
                            </div>
                          ) : isAdminOwner || isDeveloperAccount ? (
                            "All Modules"
                          ) : (
                            <>
                              {(admin.permissions || [])
                                .map(
                                  (permission) =>
                                    AVAILABLE_MODULES.find(
                                      (item) => item.key === permission
                                    )?.label || permission
                                )
                                .join(", ") || "None"}
                            </>
                          )}
                        </td>

                        <td>
                          <span
                            className={`admin-status ${
                              !isActive
                                ? "revoked"
                                : isPending
                                  ? "pending"
                                  : "active"
                            }`}
                          >
                            {!isActive
                              ? "Revoked"
                              : isPending
                                ? "Invitation Pending"
                                : "Active"}
                          </span>
                        </td>

                        <td>
                          {canManage && (
                            <div className="admin-row-actions">
                              {isStaff && (
                                <button
                                  type="button"
                                  className="admin-access-button"
                                  onClick={() =>
                                    startEditingPermissions(admin)
                                  }
                                >
                                  <Pencil size={14} />
                                  Permissions
                                </button>
                              )}

                              {isOwner && !isPending && (
                                <>
                                  {!isChangingRole ? (
                                    <button
                                      type="button"
                                      className="admin-access-button role"
                                      onClick={() => {
                                        setEditingRoleId(admin.id);
                                        setRolePermissions(
                                          admin.permissions || []
                                        );
                                        setEditingAdminId(null);
                                      }}
                                    >
                                      <UserCog size={14} />
                                      Change Role
                                    </button>
                                  ) : (
                                    <div className="admin-role-editor">
                                      {isDeveloperAccount && (
                                        <>
                                          <p>Choose Staff permissions</p>
                                          <div className="admin-permission-grid">
                                            {AVAILABLE_MODULES.map((module) => (
                                              <label
                                                key={module.key}
                                                className="admin-permission-option"
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={rolePermissions.includes(
                                                    module.key
                                                  )}
                                                  onChange={() =>
                                                    togglePermission(
                                                      module.key,
                                                      setRolePermissions
                                                    )
                                                  }
                                                />
                                                <span>{module.label}</span>
                                              </label>
                                            ))}
                                          </div>
                                        </>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          changeRole(
                                            admin,
                                            isStaff ? "developer" : "staff"
                                          )
                                        }
                                        disabled={saving}
                                      >
                                        {isStaff
                                          ? "Promote to Developer"
                                          : "Demote to Staff"}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingRoleId(null)
                                        }
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}

                              <button
                                type="button"
                                className={
                                  isActive
                                    ? "admin-access-button revoke"
                                    : "admin-access-button activate"
                                }
                                onClick={() =>
                                  handleAccessChange(admin, !isActive)
                                }
                              >
                                {isActive ? "Revoke" : "Activate"}
                              </button>

                              <button
                                type="button"
                                className="admin-access-button delete"
                                onClick={() => handleDelete(admin)}
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </div>
                          )}

                          {isAdminOwner && <span>Protected Owner</span>}

                          {isDeveloper &&
                            isDeveloperAccount && (
                              <span>Owner managed</span>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <a href="#admin" className="admin-management-back-link">
          <ArrowLeft size={17} />
          Back to Dashboard
        </a>
      </main>
    </div>
  );
}

export default AdminManagement;
