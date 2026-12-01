import { useEffect, useState } from "react";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { fetchMenuItems } from "../services/menuService.js";
import "./MenuSection.css";

// Demo menu for live website
const demoDishes = [
  {
    _id: "demo-1",
    name: "Paneer Tikka",
    description: "Delicious grilled paneer with traditional Indian spices.",
    price: 299,
    category: "Indian Starter",
    image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600",
    isAvailable: true,
  },
  {
    _id: "demo-2",
    name: "Butter Chicken",
    description: "Creamy tomato gravy with tender chicken pieces.",
    price: 399,
    category: "Chef's Special",
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    isAvailable: true,
  },
  {
    _id: "demo-3",
    name: "Veg Biryani",
    description: "Aromatic basmati rice cooked with fresh vegetables.",
    price: 299,
    category: "Main Course",
    image: "https://images.unsplash.com/photo-1563379091339-03246963d51a?w=600",
    isAvailable: true,
  },
  {
    _id: "demo-4",
    name: "Chocolate Brownie",
    description: "Rich chocolate brownie for a perfect sweet ending.",
    price: 199,
    category: "Dessert",
    image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600",
    isAvailable: true,
  },
];

function MenuSection() {
  const { addToCart } = useCart();

  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMenu = async () => {
      try {
        const data = await fetchMenuItems();

        if (Array.isArray(data) && data.length > 0) {
          setDishes(
            data.filter((dish) => dish.isAvailable !== false)
          );
        } else {
          setDishes(demoDishes);
        }
      } catch (err) {
        console.error("Menu loading error:", err);
        setDishes(demoDishes);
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
                    <div className="menu-card-image">🍽️</div>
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