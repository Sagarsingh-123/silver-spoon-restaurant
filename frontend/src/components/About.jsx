import { useEffect, useState } from "react";
import { Award, Heart, Leaf } from "lucide-react";
import { fetchSettings } from "../services/settingsService.js";
import "./About.css";

const features = [
  {
    icon: Heart,
    title: "Made with Passion",
    description: "Every dish is prepared with care, passion and attention.",
  },
  {
    icon: Leaf,
    title: "Fresh Ingredients",
    description: "We believe in quality ingredients and authentic flavors.",
  },
  {
    icon: Award,
    title: "Quality & Taste",
    description: "An unforgettable dining experience with every visit.",
  },
];

function About() {
  const [restaurantName, setRestaurantName] = useState("Silver Spoon");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await fetchSettings();

        if (settings?.restaurantName?.trim()) {
          setRestaurantName(settings.restaurantName.trim());
        }
      } catch (error) {
        console.error("Unable to load About settings:", error);
      }
    };

    loadSettings();
  }, []);

  return (
    <section className="about-section section-padding" id="about">
      <div className="container about-container">
        <div className="about-image-wrapper">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85"
            alt="Elegant restaurant dining experience"
            className="about-image"
          />

          <div className="about-image-badge">
            <span className="badge-number">
              {restaurantName.charAt(0).toUpperCase()}
            </span>
            <span>{restaurantName}</span>
          </div>
        </div>

        <div className="about-content">
          <span className="about-tag">OUR STORY</span>

          <h2 className="section-title">
            A Place Where Taste Meets <span>Elegance</span>
          </h2>

          <p className="about-description">
            Welcome to {restaurantName}, where great food and beautiful
            moments come together. We believe dining is more than just a meal —
            it is an experience filled with warmth, flavor and memories.
          </p>

          <p className="about-description">
            From thoughtfully selected ingredients to carefully crafted
            dishes, our team brings passion and creativity to every plate.
            We invite you to enjoy the art of dining with us.
          </p>

          <div className="about-features">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div className="about-feature" key={feature.title}>
                  <div className="about-feature-icon">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <a href="#menu" className="btn btn-primary about-btn">
            Discover Our Menu
          </a>
        </div>
      </div>
    </section>
  );
}

export default About;