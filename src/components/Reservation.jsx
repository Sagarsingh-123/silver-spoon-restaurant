import { useState } from "react";
import { CalendarDays, Clock, Users, Phone, User } from "lucide-react";
import "./Reservation.css";

function Reservation() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    date: "",
    time: "",
    guests: "2",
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
    alert("Reservation form submitted! Backend will be connected soon.");
  };

  return (
    <section className="reservation-section section-padding" id="reservation">
      <div className="container reservation-container">
        <div className="reservation-info">
          <span className="reservation-tag">BOOK YOUR EXPERIENCE</span>

          <h2 className="section-title">
            Reserve Your <span>Table</span>
          </h2>

          <p className="section-subtitle">
            Plan your visit and enjoy an unforgettable dining experience.
            Reserve your table in just a few steps.
          </p>

          <div className="reservation-note">
            <Clock size={22} />
            <div>
              <h3>Opening Hours</h3>
              <p>Monday - Sunday</p>
              <p>11:00 AM - 11:00 PM</p>
            </div>
          </div>
        </div>

        <form className="reservation-form" onSubmit={handleSubmit}>
          <div className="reservation-form-heading">
            <h3>Book a Table</h3>
            <p>Fill in your details below</p>
          </div>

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
                  required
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
                  <option value="1">1 Guest</option>
                  <option value="2">2 Guests</option>
                  <option value="3">3 Guests</option>
                  <option value="4">4 Guests</option>
                  <option value="5">5 Guests</option>
                  <option value="6">6 Guests</option>
                  <option value="7">7 Guests</option>
                  <option value="8">8 Guests</option>
                  <option value="9">9 Guests</option>
                  <option value="10">10 Guests</option>
                </select>
              </div>
            </div>

            <div className="reservation-field full-width">
              <label htmlFor="message">Special Request (Optional)</label>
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

          <button type="submit" className="reservation-submit-btn">
            Confirm Reservation
          </button>
        </form>
      </div>
    </section>
  );
}

export default Reservation;