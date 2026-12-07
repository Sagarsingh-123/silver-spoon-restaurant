
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Users,
  Phone,
  User,
  Mail,
  Ticket,
} from "lucide-react";

import { createReservation } from "../services/reservationService.js";
import { fetchSettings } from "../services/settingsService.js";
import "./Reservation.css";

function Reservation() {
  const [restaurantSettings, setRestaurantSettings] = useState({
    restaurantName: "Silver Spoon Restaurant",
    openingHours: "11:00 AM - 11:00 PM",
  });

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    guests: "2",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await fetchSettings();

        setRestaurantSettings((previous) => ({
          ...previous,
          ...settings,
        }));
      } catch (err) {
        console.error("Settings Error:", err);
      }
    };

    loadSettings();
  }, []);

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setSuccess("");
    setReservationId("");
    setError("");

    try {
      const response = await createReservation({
        customerName: formData.name,
        customerPhone: formData.phone,
        customerEmail: formData.email,
        guests: Number(formData.guests),
        reservationDate: formData.date,
        reservationTime: formData.time,
        specialRequest: formData.message,
      });

      const createdReservation = response.reservation;

      setReservationId(
        createdReservation?.reservationId ||
        response.reservationId ||
        ""
      );

      setSuccess(
        response.message ||
        "Your reservation request has been submitted successfully!"
      );

      setFormData({
        name: "",
        phone: "",
        email: "",
        date: "",
        time: "",
        guests: "2",
        message: "",
      });
    } catch (err) {
      console.error("Reservation Error:", err);

      setError(
        err.message ||
        "Unable to submit reservation. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="reservation-section section-padding"
      id="reservation"
    >
      <div className="container reservation-container">
        <div className="reservation-info">
          <span className="reservation-tag">
            BOOK YOUR EXPERIENCE
          </span>

          <h2 className="section-title">
            Reserve Your <span>Table</span>
          </h2>

          <p className="section-subtitle">
            Plan your visit to {restaurantSettings.restaurantName} and
            enjoy an unforgettable dining experience. Reserve your
            table in just a few steps.
          </p>

          <div className="reservation-note">
            <Clock size={22} />

            <div>
              <h3>Opening Hours</h3>
              <p>Monday - Sunday</p>
              <p>{restaurantSettings.openingHours}</p>
            </div>
          </div>
        </div>

        <form
          className="reservation-form"
          onSubmit={handleSubmit}
        >
          <div className="reservation-form-heading">
            <h3>Book a Table</h3>
            <p>Fill in your details below</p>
          </div>

          {success && (
            <div className="cart-success-message">
              <p>{success}</p>

              {reservationId && (
                <div className="reservation-confirmation-id">
                  <Ticket size={19} />
                  <span>
                    Reservation ID: <strong>{reservationId}</strong>
                  </span>
                </div>
              )}

              {sessionStorage.getItem("customerToken") ? (
                <p className="reservation-tracking-note">
                  You can track this booking from your My Reservations
                  section in your profile.
                </p>
              ) : (
                <p className="reservation-tracking-note">
                  Save your Reservation ID. Login before booking next
                  time to manage your reservations from your profile.
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="cart-error-message">
              {error}
            </div>
          )}

          <div className="reservation-form-grid">
            <div className="reservation-field">
              <label htmlFor="name">Full Name</label>

              <div className="reservation-input-wrapper">
                <User size={18} />

                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter your name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="reservation-field">
              <label htmlFor="phone">Phone Number</label>

              <div className="reservation-input-wrapper">
                <Phone size={18} />

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  maxLength="10"
                  required
                />
              </div>
            </div>

            <div className="reservation-field">
              <label htmlFor="email">Email Address (Optional)</label>

              <div className="reservation-input-wrapper">
                <Mail size={18} />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="reservation-field">
              <label htmlFor="date">Reservation Date</label>

              <div className="reservation-input-wrapper">
                <CalendarDays size={18} />

                <input
                  id="date"
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleChange}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>
            </div>

            <div className="reservation-field">
              <label htmlFor="time">Reservation Time</label>

              <div className="reservation-input-wrapper">
                <Clock size={18} />

                <select
                  id="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select time</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="1:00 PM">1:00 PM</option>
                  <option value="2:00 PM">2:00 PM</option>
                  <option value="3:00 PM">3:00 PM</option>
                  <option value="4:00 PM">4:00 PM</option>
                  <option value="5:00 PM">5:00 PM</option>
                  <option value="6:00 PM">6:00 PM</option>
                  <option value="7:00 PM">7:00 PM</option>
                  <option value="8:00 PM">8:00 PM</option>
                  <option value="9:00 PM">9:00 PM</option>
                  <option value="10:00 PM">10:00 PM</option>
                </select>
              </div>
            </div>

            <div className="reservation-field full-width">
              <label htmlFor="guests">Number of Guests</label>

              <div className="reservation-input-wrapper">
                <Users size={18} />

                <select
                  id="guests"
                  name="guests"
                  value={formData.guests}
                  onChange={handleChange}
                  required
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(
                    (number) => (
                      <option key={number} value={number}>
                        {number} {number === 1 ? "Guest" : "Guests"}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="reservation-field full-width">
              <label htmlFor="message">
                Special Request (Optional)
              </label>

              <textarea
                id="message"
                name="message"
                placeholder="Any special request?"
                rows="3"
                value={formData.message}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            className="reservation-submit-btn"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Confirm Reservation"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Reservation;
