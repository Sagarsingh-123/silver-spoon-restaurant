import { useState } from "react";
import { PartyPopper, Users, CalendarDays, Phone } from "lucide-react";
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

function Events() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    eventType: "",
    date: "",
    guests: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Event enquiry submitted! Backend will be connected soon.");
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
            with delicious food and a warm atmosphere at Silver Spoon.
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
                placeholder="Decoration, special food or other requirements..."
                value={formData.message}
                onChange={handleChange}
              />
            </div>
          </div>

          <button type="submit" className="events-submit-btn">
            Send Event Enquiry
          </button>
        </form>
      </div>
    </section>
  );
}

export default Events;