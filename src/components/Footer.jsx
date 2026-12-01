import { MapPin, Phone, Mail, Clock } from "lucide-react";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="container footer-container">

        <div className="footer-about">
          <h2>Silver <span>Spoon</span></h2>
          <p>
            Experience delicious food, warm hospitality and
            memorable moments at Silver Spoon.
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

          <p><MapPin size={18} /> Restaurant Address</p>
          <p><Phone size={18} /> +91 00000 00000</p>
          <p><Mail size={18} /> info@silverspoon.com</p>
          <p><Clock size={18} /> 11 AM - 11 PM</p>
        </div>

      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} Silver Spoon. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;