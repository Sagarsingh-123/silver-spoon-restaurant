import { useEffect, useState } from "react";
import {
  PartyPopper,
  Users,
  CalendarDays,
  Phone,
  Mail,
} from "lucide-react";

import { createEvent } from "../services/eventService";
import { fetchSettings } from "../services/settingsService.js";
import "./Events.css";

const eventTypes = [
  "Birthday Party",
  "Anniversary",
  "Kitty Party",
  "Family Get-together",
  "Farewell",
  "Friends Gathering",
  "Date Night",
  "Small Corporate Meetup",
];

const initialFormData = {
  name: "",
  phone: "",
  email: "",
  eventType: "",
  date: "",
  guests: "",
  message: "",
};

function Events() {
  const [restaurantName, setRestaurantName] = useState(
    "Silver Spoon Restaurant"
  );

  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await fetchSettings();

        if (settings?.restaurantName) {
          setRestaurantName(settings.restaurantName);
        }
      } catch (err) {
        console.error("Settings Error:", err);
      }
    };

    loadSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setSuccess("");
    setError("");

    try {
      await createEvent(formData);

      setSuccess(
        "Your event enquiry has been submitted successfully! A confirmation email has been sent to your email address."
      );

      setFormData(initialFormData);
    } catch (err) {
      setError(
        err.message || "Unable to submit enquiry. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="events-section section-padding" id="events">
      <div className="container events-container">
        <div className="events-info">
          <span className="events-tag">CELEBRATE WITH US</span>

          <h2 className="section-title">
            Make Your Moments <span>Special</span>
          </h2>

          <p className="section-subtitle">
            Celebrate birthdays, anniversaries and special gatherings
            with delicious food and a warm atmosphere at {restaurantName}.
          </p>

          <div className="events-feature">
            <PartyPopper size={24} />
            <div>
              <h3>Special Celebrations</h3>
              <p>Celebrate your special moments with us.</p>
            </div>
          </div>

          <div className="events-feature">
            <Users size={24} />
            <div>
              <h3>Small Gatherings</h3>
              <p>Perfect for family, friends and small groups.</p>
            </div>
          </div>

          <div className="events-feature">
            <CalendarDays size={24} />
            <div>
              <h3>Plan in Advance</h3>
              <p>Send an enquiry to plan your celebration.</p>
            </div>
          </div>
        </div>

        <form className="events-form" onSubmit={handleSubmit}>
          <div className="events-form-heading">
            <h3>Plan Your Event</h3>
            <p>Tell us about your celebration</p>
          </div>

          <div className="events-form-grid">
            <div className="events-field">
              <label htmlFor="event-name">Full Name</label>
              <input
                id="event-name"
                name="name"
                type="text"
                placeholder="Your name"
                value={formData.name}
                onChange={handleChange}
                maxLength="80"
                required
              />
            </div>

            <div className="events-field">
              <label htmlFor="event-phone">Phone Number</label>
              <div className="events-input-icon">
                <Phone size={18} />
                <input
                  id="event-phone"
                  name="phone"
                  type="tel"
                  placeholder="Your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  maxLength="20"
                  required
                />
              </div>
            </div>

            <div className="events-field full-width">
              <label htmlFor="event-email">Email Address</label>
              <div className="events-input-icon">
                <Mail size={18} />
                <input
                  id="event-email"
                  name="email"
                  type="email"
                  placeholder="Your email address"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength="120"
                  required
                />
              </div>
            </div>

            <div className="events-field full-width">
              <label htmlFor="event-type">Event Type</label>
              <select
                id="event-type"
                name="eventType"
                value={formData.eventType}
                onChange={handleChange}
                required
              >
                <option value="">Select event</option>
                {eventTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="events-field">
              <label htmlFor="event-date">Event Date</label>
              <input
                id="event-date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                required
              />
            </div>

            <div className="events-field">
              <label htmlFor="event-guests">Expected Guests</label>
              <input
                id="event-guests"
                name="guests"
                type="number"
                min="1"
                max="100"
                placeholder="Number of guests"
                value={formData.guests}
                onChange={handleChange}
                required
              />
            </div>

            <div className="events-field full-width">
              <label htmlFor="event-message">Additional Details</label>
              <textarea
                id="event-message"
                name="message"
                rows="4"
                maxLength="1000"
                placeholder="Decoration, special food or other requirements..."
                value={formData.message}
                onChange={handleChange}
              />
            </div>
          </div>

          {success && <p className="events-success">{success}</p>}
          {error && <p className="events-error">{error}</p>}

          <button
            type="submit"
            className="events-submit-btn"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Send Event Enquiry"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Events;