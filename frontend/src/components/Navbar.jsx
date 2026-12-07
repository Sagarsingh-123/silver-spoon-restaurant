
import { useEffect, useState } from "react";
import {
  Menu,
  X,
  Utensils,
  ShoppingCart,
  User,
  LogOut,
} from "lucide-react";

import { useCart } from "../context/CartContext";
import { fetchSettings } from "../services/settingsService.js";
import "./Navbar.css";

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Menu", href: "#menu" },
  { label: "Gallery", href: "#gallery" },
  { label: "Contact", href: "#contact" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [restaurantName, setRestaurantName] = useState("Silver Spoon");

  const [customer, setCustomer] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("customer")) || null;
    } catch {
      return null;
    }
  });

  const { cartCount } = useCart();

  useEffect(() => {
    const loadRestaurantName = async () => {
      try {
        const settings = await fetchSettings();

        if (settings?.restaurantName?.trim()) {
          setRestaurantName(settings.restaurantName.trim());
        }
      } catch (error) {
        console.error("Unable to load restaurant name:", error);
      }
    };

    loadRestaurantName();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    sessionStorage.removeItem("customerToken");
    sessionStorage.removeItem("customer");
    setCustomer(null);
    closeMenu();
    window.location.hash = "#home";
  };

  const nameParts = restaurantName.split(/\s+/);
  const firstName = nameParts.shift() || "Silver";
  const secondName = nameParts.join(" ");

  return (
    <header className="navbar">
      <div className="navbar-container container">
        <a href="#home" className="navbar-logo" onClick={closeMenu}>
          <Utensils size={27} className="logo-icon" />

          <span>
            {firstName}{" "}
            <span className="logo-highlight">{secondName}</span>
          </span>
        </a>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

        <nav className={`navbar-links ${menuOpen ? "active" : ""}`}>
          {navLinks.map((link) => (
            <a key={link.label} href={link.href} onClick={closeMenu}>
              {link.label}
            </a>
          ))}

          <a href="#cart" className="navbar-cart" onClick={closeMenu}>
            <ShoppingCart size={18} />
            <span>Cart</span>
            <span className="navbar-cart-count">{cartCount}</span>
          </a>

          <a
            href="#reservation"
            className="navbar-reservation"
            onClick={closeMenu}
          >
            Reserve a Table
          </a>

          {customer ? (
            <div className="navbar-customer">
              <a
                href="#customer-profile"
                className="navbar-customer-name"
                onClick={closeMenu}
              >
                <User size={17} />
                {customer.name}
              </a>

              <button
                type="button"
                className="navbar-customer-logout"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          ) : (
            <a
              href="#customer-auth"
              className="navbar-customer-login"
              onClick={closeMenu}
            >
              <User size={17} />
              Customer Login
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
