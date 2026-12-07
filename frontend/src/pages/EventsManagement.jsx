import { useEffect, useState } from "react";
import {
  CalendarDays,
  Users,
  Phone,
  Trash2,
  RefreshCw,
  Copy,
  Mail,
  Clock,
  IndianRupee,
  CheckCircle,
  XCircle,
} from "lucide-react";

import {
  fetchEvents,
  updateEventStatus,
  updateEventBookingStatus,
  deleteEvent,
} from "../services/eventService";

import AdminNavigation from "../components/AdminNavigation.jsx";
import "./EventsManagement.css";

function EventsManagement() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [bookingUpdatingId, setBookingUpdatingId] = useState("");
  const [amountData, setAmountData] = useState({});

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchEvents();

      const updatedEvents = data.map((event) => ({
        ...event,
        bookingUrl: event.bookingToken
          ? `${window.location.origin}/#event-booking/${event.bookingToken}`
          : null,
      }));

      setEvents(updatedEvents);
    } catch (err) {
      setError(err.message || "Unable to load event enquiries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      setUpdatingId(id);

      const updatedEvent = await updateEventStatus(id, status);

      setEvents((previous) =>
        previous.map((event) =>
          event._id === id
            ? {
                ...updatedEvent,
                bookingUrl: updatedEvent.bookingToken
                  ? `${window.location.origin}/#event-booking/${updatedEvent.bookingToken}`
                  : null,
              }
            : event
        )
      );

      if (status === "Accepted") {
        alert(
          updatedEvent.customerEmail
            ? "Enquiry accepted. Booking link email has been sent to the customer."
            : "Enquiry accepted. Customer email is missing."
        );
      } else if (status === "Rejected") {
        alert("Enquiry status updated to Rejected.");
      }
    } catch (err) {
      alert(err.message || "Unable to update status");
    } finally {
      setUpdatingId("");
    }
  };

  const handleAmountChange = (id, field, value) => {
    setAmountData((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }));
  };

  const handleBookingStatus = async (event, status) => {
    if (status === "Cancelled") {
      const confirmed = window.confirm(
        "Are you sure you want to cancel this event booking?"
      );

      if (!confirmed) return;
    }

    const amounts = amountData[event._id] || {};
    const totalAmount = amounts.totalAmount ?? event.totalAmount ?? "";
    const advanceAmount = amounts.advanceAmount ?? event.advanceAmount ?? "";

    if (status === "Confirmed") {
      const total = Number(totalAmount);
      const advance = Number(advanceAmount);

      if (
        totalAmount === "" ||
        advanceAmount === "" ||
        !Number.isFinite(total) ||
        !Number.isFinite(advance) ||
        total < 0 ||
        advance < 0 ||
        advance > total
      ) {
        alert(
          "Please enter valid Total Amount and Advance Amount. Advance cannot be greater than Total Amount."
        );
        return;
      }
    }

    try {
      setBookingUpdatingId(event._id);

      const updatedEvent = await updateEventBookingStatus(
        event._id,
        status,
        status === "Confirmed" ? totalAmount : undefined,
        status === "Confirmed" ? advanceAmount : undefined
      );

      setEvents((previous) =>
        previous.map((item) =>
          item._id === event._id
            ? {
                ...item,
                ...updatedEvent,
                bookingUrl: item.bookingUrl,
              }
            : item
        )
      );

      alert(
        status === "Confirmed"
          ? "Event booking confirmed. Customer notification email has been sent."
          : "Event booking cancelled. Customer notification email has been sent."
      );
    } catch (err) {
      alert(err.message || "Unable to update event booking");
    } finally {
      setBookingUpdatingId("");
    }
  };

  const handleCopyLink = async (bookingUrl) => {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      alert("Booking link copied successfully!");
    } catch {
      alert("Unable to copy link. Please copy it manually.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event enquiry?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      await deleteEvent(id);

      setEvents((previous) =>
        previous.filter((event) => event._id !== id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete enquiry");
    } finally {
      setDeletingId("");
    }
  };

  const filteredEvents = events.filter((event) => {
    const query = search.toLowerCase();

    const matchesSearch =
      event.customerName?.toLowerCase().includes(query) ||
      event.customerPhone?.includes(search) ||
      event.customerEmail?.toLowerCase().includes(query) ||
      event.eventType?.toLowerCase().includes(query);

    const matchesFilter =
      filter === "All" || event.enquiryStatus === filter;

    return matchesSearch && matchesFilter;
  });

  const counts = {
    Total: events.length,
    Pending: events.filter((e) => e.enquiryStatus === "Pending").length,
    Contacted: events.filter((e) => e.enquiryStatus === "Contacted").length,
    Accepted: events.filter((e) => e.enquiryStatus === "Accepted").length,
    Rejected: events.filter((e) => e.enquiryStatus === "Rejected").length,
  };

  const formatBudget = (amount) => {
    if (amount === undefined || amount === null || amount === "") {
      return "Not provided";
    }

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="events-management">
      <aside className="events-sidebar">
        <h2>
          Silver <span>Spoon</span>
        </h2>

        <p>MANAGEMENT</p>

        <nav>
          <a href="#admin">Dashboard</a>
          <a href="#admin/menu">Menu Management</a>
          <a href="#admin/orders">Orders</a>
          <a href="#admin/reservations">Reservations</a>
          <a href="#admin/events" className="active">
            Event Enquiries
          </a>
        </nav>

        <a href="/" className="events-back">
          ← Back to Website
        </a>
      </aside>

      <main className="events-main">
        <AdminNavigation />

        <div className="events-management-header">
          <div>
            <span className="admin-tag">SILVER SPOON ADMIN</span>
            <h1>Event Enquiries</h1>
            <p>Manage customer celebration enquiries</p>
          </div>

          <button
            className="events-refresh-btn"
            onClick={loadEvents}
            disabled={loading}
          >
            <RefreshCw size={17} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="events-stats">
          {Object.entries(counts).map(([label, value]) => (
            <div className="events-stat-card" key={label}>
              <span>{label} Enquiries</span>
              <h2>{value}</h2>
            </div>
          ))}
        </div>

        <div className="events-toolbar">
          <input
            type="text"
            placeholder="Search name, phone, email or event..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Contacted">Contacted</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {error ? (
          <div className="events-error-box">
            <p>{error}</p>
            <button onClick={loadEvents}>Try Again</button>
          </div>
        ) : loading ? (
          <p className="events-loading">Loading enquiries...</p>
        ) : filteredEvents.length === 0 ? (
          <div className="events-empty">
            <CalendarDays size={40} />
            <h3>No Event Enquiries Found</h3>
            <p>New customer enquiries will appear here.</p>
          </div>
        ) : (
          <div className="events-table-wrapper">
            <table className="events-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Event Details</th>
                  <th>Guests</th>
                  <th>Special Request</th>
                  <th>Status</th>
                  <th>Booking Link</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredEvents.map((event) => (
                  <tr key={event._id}>
                    <td>
                      <strong>{event.customerName}</strong>

                      <span className="events-phone">
                        <Phone size={13} />
                        {event.customerPhone}
                      </span>

                      <span className="events-phone">
                        <Mail size={13} />
                        {event.customerEmail || "No email"}
                      </span>
                    </td>

                    <td>
                      <strong>{event.eventType}</strong>
                      <span className="events-date">
                        <CalendarDays size={13} />
                        {event.eventDate}
                      </span>
                    </td>

                    <td>
                      <span className="events-guests">
                        <Users size={15} />
                        {event.guests}
                      </span>
                    </td>

                    <td>{event.specialRequest || "No special request"}</td>

                    <td>
                      <select
                        className={`event-status-select status-${event.enquiryStatus?.toLowerCase()}`}
                        value={event.enquiryStatus}
                        disabled={updatingId === event._id}
                        onChange={(e) =>
                          handleStatusChange(event._id, e.target.value)
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>

                      {updatingId === event._id && <small>Updating...</small>}
                    </td>

                    <td>
                      {event.enquiryStatus === "Accepted" &&
                      event.bookingUrl ? (
                        <button
                          className="event-copy-btn"
                          onClick={() => handleCopyLink(event.bookingUrl)}
                        >
                          <Copy size={15} />
                          Copy Link
                        </button>
                      ) : (
                        <span>Not available</span>
                      )}
                    </td>

                    <td>
                      <button
                        className="event-delete-btn"
                        disabled={
                          deletingId === event._id ||
                          updatingId === event._id
                        }
                        onClick={() => handleDelete(event._id)}
                        title="Delete enquiry"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <section className="final-booking-section">
          <h2>Final Event Booking Details</h2>
          <p>Customer requirements and booking information</p>

          {events.filter((event) => event.bookingStatus !== "Not Started")
            .length === 0 ? (
            <p>No final booking details submitted yet.</p>
          ) : (
            <div className="final-booking-grid">
              {events
                .filter((event) => event.bookingStatus !== "Not Started")
                .map((event) => (
                  <div className="final-booking-card" key={event._id}>
                    <h3>{event.customerName}</h3>

                    <p><strong>Event:</strong> {event.eventType}</p>

                    <p>
                      <Mail size={15} />
                      <strong>Email:</strong>{" "}
                      {event.customerEmail || "Not provided"}
                    </p>

                    <p>
                      <Phone size={15} />
                      <strong>Phone:</strong> {event.customerPhone}
                    </p>

                    <p>
                      <CalendarDays size={15} />
                      <strong>Date:</strong> {event.eventDate}
                    </p>

                    <p>
                      <Clock size={15} />
                      <strong>Event Time:</strong>{" "}
                      {event.eventTime || "Not provided"}
                    </p>

                    <p>
                      <Users size={15} />
                      <strong>Final Guests:</strong>{" "}
                      {event.finalGuests || "Not provided"}
                    </p>

                    <p>
                      <strong>Decoration Details:</strong>
                      <br />
                      {event.decorationDetails || "Not provided"}
                    </p>

                    <p>
                      <strong>Food Preferences:</strong>
                      <br />
                      {event.foodPreferences || "Not provided"}
                    </p>

                    <p>
                      <IndianRupee size={15} />
                      <strong>Budget:</strong> {formatBudget(event.budget)}
                    </p>

                    <p>
                      <strong>Additional Requirements:</strong>
                      <br />
                      {event.finalSpecialRequest || "Not provided"}
                    </p>

                    <hr />

                    <p>
                      <strong>Booking Status:</strong> {event.bookingStatus}
                    </p>

                    <p>
                      <strong>Total Amount:</strong>{" "}
                      {formatBudget(event.totalAmount)}
                    </p>

                    <p>
                      <strong>Advance Amount:</strong>{" "}
                      {formatBudget(event.advanceAmount)}
                    </p>

                    <p>
                      <strong>Payment Status:</strong>{" "}
                      {event.paymentStatus || "Not Started"}
                    </p>

                    {event.bookingStatus === "Details Submitted" && (
                      <div className="event-booking-controls">
                        <hr />
                        <h4>Confirm Final Booking</h4>

                        <label>Total Amount (₹)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Enter total amount"
                          value={
                            amountData[event._id]?.totalAmount ??
                            event.totalAmount ??
                            ""
                          }
                          onChange={(e) =>
                            handleAmountChange(
                              event._id,
                              "totalAmount",
                              e.target.value
                            )
                          }
                        />

                        <label>Advance Amount (₹)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Enter advance amount"
                          value={
                            amountData[event._id]?.advanceAmount ??
                            event.advanceAmount ??
                            ""
                          }
                          onChange={(e) =>
                            handleAmountChange(
                              event._id,
                              "advanceAmount",
                              e.target.value
                            )
                          }
                        />

                        <button
                          className="event-confirm-btn"
                          disabled={bookingUpdatingId === event._id}
                          onClick={() =>
                            handleBookingStatus(event, "Confirmed")
                          }
                        >
                          <CheckCircle size={17} />
                          {bookingUpdatingId === event._id
                            ? "Updating..."
                            : "Confirm Booking"}
                        </button>

                        <button
                          className="event-cancel-btn"
                          disabled={bookingUpdatingId === event._id}
                          onClick={() =>
                            handleBookingStatus(event, "Cancelled")
                          }
                        >
                          <XCircle size={17} />
                          Cancel Booking
                        </button>
                      </div>
                    )}

                    {event.bookingStatus === "Confirmed" && (
                      <p className="event-booking-success">
                        <CheckCircle size={16} />
                        Booking Confirmed
                      </p>
                    )}

                    {event.bookingStatus === "Cancelled" && (
                      <p className="event-booking-cancelled">
                        <XCircle size={16} />
                        Booking Cancelled
                      </p>
                    )}

                    {event.paymentStatus === "Paid" && (
                      <p className="event-booking-success">
                        <CheckCircle size={16} />
                        Advance Payment Received
                      </p>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default EventsManagement;