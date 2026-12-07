import { useEffect, useState } from "react";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { fetchSettings } from "../services/settingsService.js";
import "./Footer.css";

function Footer() {
  const [settings, setSettings] = useState({
    restaurantName: "Silver Spoon",
    phone: "+91 00000 00000",
    email: "info@silverspoon.com",
    address: "Restaurant Address",
    openingHours: "11 AM - 11 PM",
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await fetchSettings();

        setSettings((previous) => ({
          ...previous,
          ...data,
        }));
      } catch (error) {
        console.error("Unable to load footer settings:", error);
      }
    };

    loadSettings();
  }, []);

  const nameParts = (settings.restaurantName || "Silver Spoon").split(/\s+/);
  const firstName = nameParts.shift() || "Silver";
  const secondName = nameParts.join(" ");

  return (
    <footer className="footer" id="contact">
      <div className="container footer-container">

        <div className="footer-about">
          <h2>
            {firstName} <span>{secondName}</span>
          </h2>

          <p>
            Experience delicious food, warm hospitality and
            memorable moments at {settings.restaurantName}.
          </p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#menu">Our Menu</a>
          <a href="#gallery">Gallery</a>
        </div>

        <div className="footer-contact">
          <h3>Contact Us</h3>

          <p>
            <MapPin size={18} />
            {settings.address || "Restaurant Address"}
          </p>

          <p>
            <Phone size={18} />
            {settings.phone || "Phone not added"}
          </p>

          <p>
            <Mail size={18} />
            {settings.email || "Email not added"}
          </p>

          <p>
            <Clock size={18} />
            {settings.openingHours || "Opening hours not added"}
          </p>
        </div>

      </div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} {settings.restaurantName}.
          {" "}All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;