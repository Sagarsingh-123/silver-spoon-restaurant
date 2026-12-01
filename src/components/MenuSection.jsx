import { useEffect, useState } from "react";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { fetchMenuItems } from "../services/menuService.js";
import "./MenuSection.css";

function MenuSection() {
  const { addToCart } = useCart();

  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMenu = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchMenuItems();

        setDishes(data.filter((dish) => dish.isAvailable !== false));
      } catch (err) {
        console.error("Menu loading error:", err);
        setError("Menu load nahi ho paya. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadMenu();
  }, []);

  return (
    <section className="menu-section section-padding" id="menu">
      <div className="container">
        <div className="menu-heading">
          <span className="menu-tag">OUR MENU</span>

          <h2 className="section-title">
            Popular <span>Dishes</span>
          </h2>

          <p className="section-subtitle">
            Explore some of our guest favourites, prepared fresh with love.
          </p>
        </div>

        {loading ? (
          <p className="section-subtitle">Loading menu...</p>
        ) : error ? (
          <p className="section-subtitle">{error}</p>
        ) : dishes.length === 0 ? (
          <p className="section-subtitle">
            No dishes available right now.
          </p>
        ) : (
          <div className="menu-grid">
            {dishes.map((dish) => (
              <article className="menu-card" key={dish._id}>
                <div className="menu-card-image-wrapper">
                  {dish.image ? (
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="menu-card-image"
                      loading="lazy"
                    />
                  ) : (
                    <div className="menu-card-image">
                      🍽️
                    </div>
                  )}

                  <span className="menu-card-category">
                    {dish.category}
                  </span>
                </div>

                <div className="menu-card-content">
                  <h3>{dish.name}</h3>
                  <p>{dish.description}</p>

                  <div className="menu-card-footer">
                    <span className="menu-card-price">
                      ₹{dish.price}
                    </span>

                    <button
                      className="menu-add-btn"
                      type="button"
                      onClick={() => addToCart(dish)}
                      aria-label={`Add ${dish.name} to cart`}
                    >
                      <ShoppingBag size={17} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="menu-view-all">
          <a href="#full-menu" className="btn btn-outline">
            View Full Menu <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}

export default MenuSection;