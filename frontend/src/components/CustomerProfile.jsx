
import { useEffect, useState } from "react";
import { io } from "socket.io-client";

import {
  User,
  Mail,
  Phone,
  LogOut,
  ShoppingBag,
  ArrowLeft,
  Package,
  RefreshCw,
  CheckCircle,
  ChefHat,
  Truck,
  CalendarDays,
  Clock,
  Users,
  Ticket,
  XCircle,
} from "lucide-react";

import {
  fetchMyReservations,
  cancelMyReservation,
} from "../services/reservationService.js";

import "./CustomerProfile.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/orders";
const SOCKET_URL = "https://silver-spoon-restaurant.onrender.com";

const trackingSteps = [
  { status: "Pending", label: "Order Received", icon: Package },
  { status: "Preparing", label: "Preparing", icon: ChefHat },
  { status: "Ready", label: "Ready for Pickup", icon: CheckCircle },
  { status: "Delivered", label: "Delivered", icon: Truck },
];

function CustomerProfile() {
  const [customer, setCustomer] = useState(null);

  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [reservationLoading, setReservationLoading] = useState(true);

  const [error, setError] = useState("");
  const [reservationError, setReservationError] = useState("");

  const [socketConnected, setSocketConnected] = useState(false);
  const [cancellingId, setCancellingId] = useState("");

  // Load logged-in customer
  useEffect(() => {
    try {
      const savedCustomer = JSON.parse(
        sessionStorage.getItem("customer")
      );

      setCustomer(savedCustomer);
    } catch {
      setCustomer(null);
    }
  }, []);

  // Load customer orders
  const loadMyOrders = async () => {
    const token = sessionStorage.getItem("customerToken");

    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/my-orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load your orders");
    } finally {
      setLoading(false);
    }
  };

  // Load customer reservations
  const loadMyReservations = async () => {
    try {
      setReservationLoading(true);
      setReservationError("");

      const data = await fetchMyReservations();

      setReservations(data);
    } catch (err) {
      setReservationError(
        err.message || "Unable to load your reservations"
      );
    } finally {
      setReservationLoading(false);
    }
  };

  // Load orders and reservations after customer login
  useEffect(() => {
    if (customer) {
      loadMyOrders();
      loadMyReservations();
    }
  }, [customer]);

  // Socket.IO connection for live order tracking
  useEffect(() => {
    const token = sessionStorage.getItem("customerToken");

    if (!customer || !token) {
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: {
        token,
      },
    });

    socket.on("connect", () => {
      console.log("Live order tracking connected!");
      setSocketConnected(true);
    });

    socket.on("disconnect", () => {
      console.log("Live order tracking disconnected!");
      setSocketConnected(false);
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
      setSocketConnected(false);
    });

    socket.on("order-status-updated", (updatedOrder) => {
      console.log("Live order update received:", updatedOrder);

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === updatedOrder.orderId
            ? {
                ...order,
                orderStatus: updatedOrder.orderStatus,
                updatedAt: updatedOrder.updatedAt,
              }
            : order
        )
      );
    });

    window.customerOrderSocket = socket;

    return () => {
      socket.disconnect();
      setSocketConnected(false);
      window.customerOrderSocket = null;
    };
  }, [customer]);

  // Join rooms for customer's own orders
  useEffect(() => {
    const socket = window.customerOrderSocket;

    if (!socket || !socketConnected) {
      return;
    }

    orders.forEach((order) => {
      socket.emit("join-order-room", order._id);
    });
  }, [orders, socketConnected]);

  // Cancel reservation
  const handleCancelReservation = async (reservation) => {
    const canCancel = ["Pending", "Confirmed"].includes(
      reservation.reservationStatus
    );

    if (!canCancel) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel reservation ${reservation.reservationId}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingId(reservation._id);
      setReservationError("");

      await cancelMyReservation(reservation._id);

      await loadMyReservations();
    } catch (err) {
      setReservationError(
        err.message || "Unable to cancel reservation"
      );
    } finally {
      setCancellingId("");
    }
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("customerToken");
    sessionStorage.removeItem("customer");

    window.location.hash = "#home";
    window.location.reload();
  };

  // Format date and time
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // Format reservation date
  const formatReservationDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Find current tracking step
  const getTrackingIndex = (status) => {
    return trackingSteps.findIndex(
      (step) =>
        step.status.toLowerCase() ===
        (status || "").toLowerCase()
    );
  };

  if (!customer) {
    return (
      <div className="customer-profile-page">
        <div className="customer-profile-card">
          <h2>Please login first</h2>
          <a href="#customer-auth">Go to Login</a>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-profile-page">
      <div className="customer-profile-card">

        <a href="#home" className="profile-back">
          <ArrowLeft size={18} />
          Back to Home
        </a>

        <div className="profile-avatar">
          <User size={40} />
        </div>

        <h1>My Account</h1>

        <p className="profile-welcome">
          Welcome, {customer.name}!
        </p>

        {/* Customer Details */}
        <div className="profile-details">
          <div>
            <User size={20} />
            <span>
              <small>Full Name</small>
              <strong>{customer.name}</strong>
            </span>
          </div>

          <div>
            <Mail size={20} />
            <span>
              <small>Email Address</small>
              <strong>{customer.email}</strong>
            </span>
          </div>

          <div>
            <Phone size={20} />
            <span>
              <small>Phone Number</small>
              <strong>
                {customer.phone || "Not available"}
              </strong>
            </span>
          </div>
        </div>

        {/* My Orders Heading */}
        <div className="profile-orders">
          <ShoppingBag size={22} />
          <div>
            <strong>My Orders</strong>
            <p>Track your restaurant orders below.</p>
          </div>
        </div>

        {/* Orders */}
        {loading ? (
          <p className="profile-loading">
            Loading your orders...
          </p>
        ) : error ? (
          <div className="orders-error">
            <p>{error}</p>

            <button onClick={loadMyOrders}>
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="no-orders">
            <Package size={35} />
            <h3>No Orders Yet</h3>
            <p>
              Your orders will appear here after placing an order.
            </p>
            <a href="#menu">Explore Menu</a>
          </div>
        ) : (
          <div className="customer-orders-list">
            <div className="orders-title-row">
              <h2>Order History ({orders.length})</h2>

              <button
                onClick={loadMyOrders}
                className="refresh-orders"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            <p className="live-tracking-status">
              {socketConnected
                ? "🟢 Live tracking connected"
                : "🟡 Connecting live tracking..."}
            </p>

            {orders.map((order) => {
              const currentStep = getTrackingIndex(
                order.orderStatus
              );

              const isCancelled =
                (order.orderStatus || "").toLowerCase() ===
                "cancelled";

              return (
                <div
                  className="customer-order-card"
                  key={order._id}
                >
                  <div className="customer-order-header">
                    <strong>
                      Order #{order._id.slice(-6).toUpperCase()}
                    </strong>

                    <span
                      className={`order-status ${(order.orderStatus || "").toLowerCase()}`}
                    >
                      {order.orderStatus || "Pending"}
                    </span>
                  </div>

                  <p className="customer-order-date">
                    {formatDate(order.createdAt)}
                  </p>

                  <div className="order-tracking">
                    <h3>Live Order Tracking</h3>

                    {isCancelled ? (
                      <p className="tracking-cancelled">
                        This order has been cancelled.
                      </p>
                    ) : currentStep === -1 ? (
                      <p>
                        Current status: {order.orderStatus || "Pending"}
                      </p>
                    ) : (
                      <div className="tracking-steps">
                        {trackingSteps.map((step, index) => {
                          const StepIcon = step.icon;
                          const completed = index <= currentStep;

                          return (
                            <div
                              className={`tracking-step ${
                                completed ? "completed" : ""
                              }`}
                              key={step.status}
                            >
                              <div className="tracking-icon">
                                <StepIcon size={18} />
                              </div>

                              <span>{step.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!isCancelled && currentStep >= 0 && (
                      <p className="tracking-message">
                        {currentStep === 0 &&
                          "Your order has been received."}

                        {currentStep === 1 &&
                          "Our kitchen is preparing your food."}

                        {currentStep === 2 &&
                          "Your order is ready!"}

                        {currentStep === 3 &&
                          "Your order has been completed. Enjoy!"}
                      </p>
                    )}
                  </div>

                  <div className="customer-order-items">
                    {order.items?.map((item, index) => (
                      <p key={index}>
                        {item.name} × {item.quantity}

                        <span>
                          ₹{item.price * item.quantity}
                        </span>
                      </p>
                    ))}
                  </div>

                  <div className="customer-order-footer">
                    <span>{order.orderType}</span>
                    <strong>
                      Total: ₹{order.totalAmount}
                    </strong>
                  </div>

                  <p className="customer-payment-status">
                    Payment: {order.paymentStatus}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* My Reservations Heading */}
        <div className="profile-orders reservation-profile-heading">
          <CalendarDays size={22} />
          <div>
            <strong>My Reservations</strong>
            <p>View and manage your table bookings.</p>
          </div>
        </div>

        {/* Reservations */}
        {reservationLoading ? (
          <p className="profile-loading">
            Loading your reservations...
          </p>
        ) : reservationError ? (
          <div className="orders-error">
            <p>{reservationError}</p>

            <button onClick={loadMyReservations}>
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : reservations.length === 0 ? (
          <div className="no-orders">
            <CalendarDays size={35} />
            <h3>No Reservations Yet</h3>
            <p>
              Your table reservations will appear here after booking.
            </p>
            <a href="#reservation">Book a Table</a>
          </div>
        ) : (
          <div className="customer-orders-list">
            <div className="orders-title-row">
              <h2>
                Reservation History ({reservations.length})
              </h2>

              <button
                onClick={loadMyReservations}
                className="refresh-orders"
                disabled={reservationLoading}
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {reservations.map((reservation) => {
              const status = reservation.reservationStatus || "Pending";

              const canCancel = ["Pending", "Confirmed"].includes(
                status
              );

              return (
                <div
                  className="customer-reservation-card"
                  key={reservation._id}
                >
                  <div className="customer-order-header">
                    <strong>
                      {reservation.reservationId || "Reservation"}
                    </strong>

                    <span
                      className={`reservation-status ${status.toLowerCase()}`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="customer-order-date">
                    Booked on: {formatDate(reservation.createdAt)}
                  </p>

                  <div className="reservation-details-grid">
                    <div>
                      <CalendarDays size={17} />
                      <span>
                        <small>Reservation Date</small>
                        <strong>
                          {formatReservationDate(
                            reservation.reservationDate
                          )}
                        </strong>
                      </span>
                    </div>

                    <div>
                      <Clock size={17} />
                      <span>
                        <small>Reservation Time</small>
                        <strong>
                          {reservation.reservationTime}
                        </strong>
                      </span>
                    </div>

                    <div>
                      <Users size={17} />
                      <span>
                        <small>Guests</small>
                        <strong>{reservation.guests}</strong>
                      </span>
                    </div>

                    <div>
                      <Ticket size={17} />
                      <span>
                        <small>Assigned Table</small>
                        <strong>
                          {reservation.tableNumber || "Not assigned yet"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {reservation.specialRequest && (
                    <div className="reservation-special-request">
                      <small>Special Request</small>
                      <p>{reservation.specialRequest}</p>
                    </div>
                  )}

                  {canCancel && (
                    <button
                      className="cancel-reservation-btn"
                      onClick={() =>
                        handleCancelReservation(reservation)
                      }
                      disabled={cancellingId === reservation._id}
                    >
                      <XCircle size={17} />
                      {cancellingId === reservation._id
                        ? "Cancelling..."
                        : "Cancel Reservation"}
                    </button>
                  )}

                  {status === "Completed" && (
                    <p className="reservation-info-message">
                      Your reservation has been completed. Thank you
                      for visiting Silver Spoon!
                    </p>
                  )}

                  {status === "Rejected" && (
                    <p className="reservation-rejected-message">
                      This reservation was rejected by the restaurant.
                    </p>
                  )}

                  {status === "Cancelled" && (
                    <p className="reservation-cancelled-message">
                      This reservation has been cancelled.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Logout */}
        <button
          className="profile-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </div>
  );
}

export default CustomerProfile;
