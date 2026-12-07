import { useEffect, useRef, useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import MenuSection from "./components/MenuSection";
import Cart from "./components/Cart";
import Gallery from "./components/Gallery";
import Reviews from "./components/Reviews";
import Reservation from "./components/Reservation";
import Events from "./components/Events";
import EventBooking from "./components/EventBooking";
import Footer from "./components/Footer";

import CustomerAuth from "./components/CustomerAuth.jsx";
import CustomerProfile from "./components/CustomerProfile.jsx";
import CustomerSetPassword from "./components/CustomerSetPassword.jsx";

import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminManagement from "./pages/AdminManagement.jsx";
import AdminSetPassword from "./pages/AdminSetPassword.jsx";
import MenuManagement from "./pages/MenuManagement.jsx";
import OrdersManagement from "./pages/OrdersManagement.jsx";
import ReservationsManagement from "./pages/ReservationsManagement.jsx";
import TableManagement from "./pages/TableManagement.jsx";
import EventsManagement from "./pages/EventsManagement.jsx";
import CustomersManagement from "./pages/CustomersManagement.jsx";
import ReviewsManagement from "./pages/ReviewsManagement.jsx";
import Analytics from "./pages/Analytics.jsx";
import Settings from "./pages/Settings.jsx";
import CouponManagement from "./pages/CouponManagement.jsx";

const API_URL = "https://silver-spoon-restaurant.onrender.com";

function getAdminDetails() {
  try {
    return JSON.parse(sessionStorage.getItem("adminDetails") || "{}");
  } catch {
    return {};
  }
}

function AccessDenied() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: "24px",
        background: "#f5f6f3",
        color: "#26352d",
      }}
    >
      <h1>Access Restricted</h1>
      <p>You do not have permission to access this module.</p>

      <button
        type="button"
        onClick={() => {
          window.location.hash = "#admin";
        }}
        style={{
          padding: "12px 22px",
          border: "none",
          borderRadius: "7px",
          background: "#173b2c",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        Back to Dashboard
      </button>
    </div>
  );
}

// Ownership confirmation page opened from the Developer's email.
function OwnershipAcceptance({ token }) {
  const requestStarted = useRef(false);

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token || requestStarted.current) return;

    requestStarted.current = true;

    const acceptOwnership = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/admin-management/ownership/accept`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Ownership confirmation failed."
          );
        }

        // Clear any previously logged-in admin session.
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminDetails");

        setSuccess(true);
        setMessage(data.message);
      } catch (error) {
        setSuccess(false);
        setMessage(
          error.message || "Unable to confirm ownership transfer."
        );
      } finally {
        setLoading(false);
      }
    };

    acceptOwnership();
  }, [token]);

  const goToLogin = () => {
    window.location.hash = "#admin";
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "24px",
        background: "#f5f6f3",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "520px",
          padding: "35px",
          borderRadius: "12px",
          background: "#fff",
          textAlign: "center",
          boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
        }}
      >
        <h1 style={{ color: "#173b2c" }}>
          Silver Spoon Restaurant
        </h1>

        {loading ? (
          <>
            <h2>Confirming Ownership...</h2>
            <p>Please wait. Do not close this page.</p>
          </>
        ) : (
          <>
            <h2 style={{ color: success ? "#218838" : "#b42318" }}>
              {success
                ? "Ownership Transferred Successfully"
                : "Ownership Confirmation Failed"}
            </h2>

            <p>{message}</p>

            {success && (
              <p>
                Please login again using your Developer account email.
                Your account will now have Owner access.
              </p>
            )}

            <button
              type="button"
              onClick={goToLogin}
              style={{
                marginTop: "18px",
                padding: "12px 24px",
                border: "none",
                borderRadius: "7px",
                background: "#173b2c",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Go to Admin Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function App() {
  const [currentHash, setCurrentHash] = useState(
    window.location.hash
  );

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(
    Boolean(sessionStorage.getItem("adminToken"))
  );

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash);
      setIsAdminLoggedIn(
        Boolean(sessionStorage.getItem("adminToken"))
      );
    };

    const handleLogout = () => {
      sessionStorage.removeItem("adminToken");
      sessionStorage.removeItem("adminDetails");

      setIsAdminLoggedIn(false);
      window.location.hash = "#admin";
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("admin-logout", handleLogout);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("admin-logout", handleLogout);
    };
  }, []);

  // Ownership Transfer Acceptance
  if (currentHash.startsWith("#accept-ownership/")) {
    const token = currentHash.replace(
      "#accept-ownership/",
      ""
    );

    return <OwnershipAcceptance token={token} />;
  }

  // Customer Event Booking
  if (currentHash.startsWith("#event-booking/")) {
    const token = currentHash.replace("#event-booking/", "");
    return <EventBooking token={token} />;
  }

  // Customer Password Setup
  if (currentHash.startsWith("#customer-set-password/")) {
    const token = currentHash.replace(
      "#customer-set-password/",
      ""
    );

    return <CustomerSetPassword token={token} />;
  }

  // Admin Password Setup
  if (currentHash.startsWith("#admin-set-password/")) {
    const token = currentHash.replace(
      "#admin-set-password/",
      ""
    );

    return <AdminSetPassword token={token} />;
  }

  // Customer Login and Signup
  if (currentHash === "#customer-auth") {
    return <CustomerAuth />;
  }

  // Customer Profile
  if (currentHash === "#customer-profile") {
    return <CustomerProfile />;
  }

  // Admin Routes
  if (currentHash.startsWith("#admin")) {
    if (!isAdminLoggedIn) {
      return (
        <AdminLogin
          onLoginSuccess={() => {
            setIsAdminLoggedIn(true);
            window.location.hash = "#admin";
          }}
        />
      );
    }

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

    const hasModuleAccess = (module) =>
      isOwner || isDeveloper || permissions.includes(module);

    // Admin Management: Owner and Developer only
    if (currentHash === "#admin/manage") {
      if (!isOwner && !isDeveloper) {
        return <AccessDenied />;
      }

      return <AdminManagement />;
    }

    // Module-level frontend route protection
    const protectedRoutes = {
      "#admin/menu": {
        permission: "menu",
        component: <MenuManagement />,
      },
      "#admin/orders": {
        permission: "orders",
        component: <OrdersManagement />,
      },
      "#admin/reservations": {
        permission: "reservations",
        component: <ReservationsManagement />,
      },
      "#admin/tables": {
        permission: "tables",
        component: <TableManagement />,
      },
      "#admin/events": {
        permission: "events",
        component: <EventsManagement />,
      },
      "#admin/customers": {
        permission: "customers",
        component: <CustomersManagement />,
      },
      "#admin/reviews": {
        permission: "reviews",
        component: <ReviewsManagement />,
      },
      "#admin/coupons": {
        permission: "coupons",
        component: <CouponManagement />,
      },
      "#admin/analytics": {
        permission: "analytics",
        component: <Analytics />,
      },
      "#admin/settings": {
        permission: "settings",
        component: <Settings />,
      },
    };

    const selectedRoute = protectedRoutes[currentHash];

    if (selectedRoute) {
      if (!hasModuleAccess(selectedRoute.permission)) {
        return <AccessDenied />;
      }

      return selectedRoute.component;
    }

    return <AdminDashboard />;
  }

  // Public Website
  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <MenuSection />
      <Cart />
      <Gallery />
      <Reviews />
      <Reservation />
      <Events />
      <Footer />
    </>
  );
}

export default App;