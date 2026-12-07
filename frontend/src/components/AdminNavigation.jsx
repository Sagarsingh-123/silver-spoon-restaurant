
import {
  ArrowLeft,
  LayoutDashboard,
  Globe,
  LogOut,
  Armchair,
} from "lucide-react";

import "./AdminNavigation.css";

function getAdminDetails() {
  try {
    return JSON.parse(sessionStorage.getItem("adminDetails") || "{}");
  } catch {
    return {};
  }
}

function AdminNavigation() {
  const adminDetails = getAdminDetails();

  const isOwner =
    adminDetails.isOwner === true ||
    adminDetails.accountType === "owner";

  const isDeveloper =
    adminDetails.isDeveloper === true ||
    adminDetails.accountType === "developer";

  const permissions = Array.isArray(adminDetails.permissions)
    ? adminDetails.permissions
    : [];

  const canAccessTables =
    isOwner || isDeveloper || permissions.includes("tables");

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.hash = "#admin";
    }
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm(
      "Are you sure you want to logout?"
    );

    if (!confirmLogout) return;

    window.dispatchEvent(new Event("admin-logout"));
  };

  return (
    <div className="admin-navigation">
      <button type="button" onClick={handleBack}>
        <ArrowLeft size={17} />
        Back
      </button>

      <button
        type="button"
        onClick={() => {
          window.location.hash = "#admin";
        }}
      >
        <LayoutDashboard size={17} />
        Dashboard
      </button>

      {canAccessTables && (
        <button
          type="button"
          onClick={() => {
            window.location.hash = "#admin/tables";
          }}
        >
          <Armchair size={17} />
          Table Management
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          window.location.hash = "";
        }}
      >
        <Globe size={17} />
        Website
      </button>

      <button
        type="button"
        onClick={handleLogout}
        className="admin-logout-button"
      >
        <LogOut size={17} />
        Logout
      </button>
    </div>
  );
}

export default AdminNavigation;
