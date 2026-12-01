import { ArrowRight, CalendarDays } from "lucide-react";
import "./Hero.css";

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-overlay">
        <div className="container hero-content">
          <span className="hero-tag">WELCOME TO SILVER SPOON</span>

          <h1>
            Taste the Art of
            <br />
            <span>Fine Dining</span>
          </h1>

          <p>
            Experience exceptional flavors, warm hospitality and
            unforgettable moments, crafted with love and passion.
          </p>

          <div className="hero-buttons">
            <a href="#menu" className="btn hero-primary-btn">
              Explore Our Menu <ArrowRight size={18} />
            </a>

            <a href="#reservation" className="btn hero-secondary-btn">
              <CalendarDays size={18} />
              Reserve a Table
            </a>
          </div>

          <div className="hero-bottom-note">
            <span>EXQUISITE FOOD</span>
            <span className="hero-dot">•</span>
            <span>EXCEPTIONAL MOMENTS</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;