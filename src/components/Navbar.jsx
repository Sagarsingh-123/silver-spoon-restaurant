import { useState } from "react";
import { Menu, X, Utensils, ShoppingCart } from "lucide-react";
import { useCart } from "../context/CartContext";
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
  const { cartCount } = useCart();

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-container container">
        <a href="#home" className="navbar-logo" onClick={closeMenu}>
          <Utensils size={27} className="logo-icon" />

          <span>
            Silver <span className="logo-highlight">Spoon</span>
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

          <a
            href="#cart"
            className="navbar-cart"
            onClick={closeMenu}
          >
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
        </nav>
      </div>
    </header>
  );
}

export default Navbar;