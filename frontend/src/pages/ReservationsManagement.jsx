
import { useEffect, useState } from "react";
import {
  fetchReservations,
  updateReservationStatus,
  deleteReservation,
} from "../services/reservationService.js";
import {
  fetchTables,
  fetchAvailableTables,
} from "../services/tableService.js";
import AdminNavigation from "../components/AdminNavigation.jsx";
import { Armchair, ExternalLink } from "lucide-react";
import "./ReservationsManagement.css";

function ReservationsManagement() {
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [assigningId, setAssigningId] = useState("");
  const [availableTables, setAvailableTables] = useState({});
  const [checkingAvailability, setCheckingAvailability] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const loadReservations = async () => {
    try {
      setRefreshing(true);
      setError("");

      const [reservationData, tableData] = await Promise.all([
        fetchReservations(),
        fetchTables(),
      ]);

      setReservations(reservationData);
      setTables(tableData);
    } catch (err) {
      setError(err.message || "Unable to load reservations");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      setUpdatingId(id);
      setError("");

      const updatedReservation =
        await updateReservationStatus(id, status);

      setReservations((previous) =>
        previous.map((reservation) =>
          reservation._id === id
            ? updatedReservation
            : reservation
        )
      );

      if (status !== "Confirmed") {
        setAvailableTables((previous) => {
          const updated = { ...previous };
          delete updated[id];
          return updated;
        });
      }
    } catch (err) {
      setError(err.message || "Unable to update status");
      await loadReservations();
    } finally {
      setUpdatingId("");
    }
  };

  const handleCheckTables = async (reservation) => {
    try {
      setCheckingAvailability(reservation._id);
      setError("");

      const available = await fetchAvailableTables(
        reservation.reservationDate,
        reservation.reservationTime,
        reservation.guests
      );

      setAvailableTables((previous) => ({
        ...previous,
        [reservation._id]: available,
      }));
    } catch (err) {
      setError(err.message || "Unable to check table availability");
    } finally {
      setCheckingAvailability("");
    }
  };

  const handleAssignTable = async (reservationId, tableId) => {
    if (!tableId) return;

    try {
      setAssigningId(reservationId);
      setError("");

      const response = await fetch(
        `https://silver-spoon-restaurant.onrender.com/api/reservations/${reservationId}/table`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
          },
          body: JSON.stringify({ tableId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to assign table");
      }

      setReservations((previous) =>
        previous.map((reservation) =>
          reservation._id === reservationId
            ? data.reservation
            : reservation
        )
      );

      setAvailableTables((previous) => ({
        ...previous,
        [reservationId]: undefined,
      }));
    } catch (err) {
      setError(err.message || "Unable to assign table");
    } finally {
      setAssigningId("");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this reservation? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await deleteReservation(id);

      setReservations((previous) =>
        previous.filter((reservation) => reservation._id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete reservation");
    } finally {
      setDeletingId("");
    }
  };

  const filteredReservations = reservations.filter((reservation) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      reservation.customerName?.toLowerCase().includes(search) ||
      reservation.customerPhone?.includes(search) ||
      reservation.reservationId?.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" ||
      reservation.reservationStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const countStatus = (status) =>
    reservations.filter(
      (reservation) => reservation.reservationStatus === status
    ).length;

  return (
    <div className="reservations-management">
      <aside className="reservation-sidebar">
        <h2>
          Silver <span>Spoon</span>
        </h2>

        <p>MANAGEMENT</p>

        <nav>
          <a href="#admin">Dashboard</a>
          <a href="#admin/menu">Menu Management</a>
          <a href="#admin/orders">Orders</a>
          <a href="#admin/reservations" className="active">
            Reservations
          </a>
          <a href="#admin/tables">Table Management</a>
        </nav>

        <a href="#home" className="reservation-back">
          ← Back to Website
        </a>
      </aside>

      <main className="reservation-admin-main">
        <AdminNavigation />

        <header className="reservation-admin-header">
          <div>
            <p>Restaurant Management</p>
            <h1>Reservations</h1>
          </div>

          <button
            type="button"
            onClick={loadReservations}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        <section className="reservation-admin-summary">
          <div>
            <span>Total Reservations</span>
            <h2>{reservations.length}</h2>
          </div>

          <div>
            <span>Pending</span>
            <h2>{countStatus("Pending")}</h2>
          </div>

          <div>
            <span>Confirmed</span>
            <h2>{countStatus("Confirmed")}</h2>
          </div>

          <div>
            <span>Completed</span>
            <h2>{countStatus("Completed")}</h2>
          </div>
        </section>

        <section className="reservation-table-section">
          <h2>All Reservations</h2>

          <div className="reservation-filters">
            <input
              type="text"
              placeholder="Search name, phone or reservation ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Reservations</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {error && (
            <p className="reservation-admin-error">{error}</p>
          )}

          {loading ? (
            <p>Loading reservations...</p>
          ) : filteredReservations.length === 0 ? (
            <p>No matching reservations found.</p>
          ) : (
            <div className="reservation-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Reservation ID</th>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Guests</th>
                    <th>Request</th>
                    <th>Table</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredReservations.map((reservation) => {
                    const available =
                      availableTables[reservation._id];

                    return (
                      <tr key={reservation._id}>
                        <td>
                          <strong>
                            {reservation.reservationId || "Not generated"}
                          </strong>
                        </td>

                        <td>
                          <strong>{reservation.customerName}</strong>
                          <small>
                            {reservation.customerEmail || "No email"}
                          </small>
                        </td>

                        <td>{reservation.customerPhone}</td>
                        <td>{reservation.reservationDate}</td>
                        <td>{reservation.reservationTime}</td>
                        <td>{reservation.guests}</td>

                        <td>
                          {reservation.specialRequest || "None"}
                        </td>

                        <td>
                          {reservation.reservationStatus === "Confirmed" ? (
                            <div className="reservation-table-assignment">
                              {reservation.tableNumber ? (
                                <strong>
                                  <Armchair size={14} />
                                  Table {reservation.tableNumber}
                                </strong>
                              ) : (
                                <span>Not assigned</span>
                              )}

                              <button
                                type="button"
                                className="reservation-check-table-btn"
                                disabled={
                                  checkingAvailability === reservation._id ||
                                  assigningId === reservation._id
                                }
                                onClick={() =>
                                  handleCheckTables(reservation)
                                }
                              >
                                {checkingAvailability === reservation._id
                                  ? "Checking..."
                                  : reservation.tableNumber
                                    ? "Change Table"
                                    : "Find Table"}
                              </button>

                              {Array.isArray(available) && (
                                <select
                                  defaultValue=""
                                  disabled={assigningId === reservation._id}
                                  onChange={(e) =>
                                    handleAssignTable(
                                      reservation._id,
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="">
                                    {available.length
                                      ? "Select table"
                                      : "No tables available"}
                                  </option>

                                  {available.map((table) => (
                                    <option
                                      key={table._id}
                                      value={table._id}
                                    >
                                      Table {table.tableNumber} — {table.capacity} seats
                                    </option>
                                  ))}
                                </select>
                              )}

                              {assigningId === reservation._id && (
                                <small>Assigning...</small>
                              )}
                            </div>
                          ) : (
                            reservation.tableNumber || "—"
                          )}
                        </td>

                        <td>
                          <select
                            value={reservation.reservationStatus}
                            disabled={
                              updatingId === reservation._id ||
                              deletingId === reservation._id
                            }
                            onChange={(e) =>
                              handleStatusChange(
                                reservation._id,
                                e.target.value
                              )
                            }
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>

                          {updatingId === reservation._id && (
                            <small>Updating...</small>
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="reservation-delete-btn"
                            disabled={
                              deletingId === reservation._id ||
                              updatingId === reservation._id
                            }
                            onClick={() => handleDelete(reservation._id)}
                          >
                            {deletingId === reservation._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ReservationsManagement;
