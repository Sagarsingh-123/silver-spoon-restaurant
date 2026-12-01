import { useCart } from "../context/CartContext";
import { ShoppingCart, Plus, Minus, Trash2 } from "lucide-react";
import "./Cart.css";

function Cart() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    cartTotal,
    clearCart,
  } = useCart();

  return (
    <section className="cart-section" id="cart">
      <div className="container">
        <div className="cart-heading">
          <span className="cart-tag">YOUR ORDER</span>
          <h2>Your Shopping Cart</h2>
          <p>Review your delicious choices before ordering.</p>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <ShoppingCart size={50} />
            <h3>Your cart is empty</h3>
            <p>Add some delicious food from our menu.</p>
            <a href="#menu" className="cart-browse-btn">
              Browse Menu
            </a>
          </div>
        ) : (
          <div className="cart-content">
            <div className="cart-items-list">
              {cartItems.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img src={item.image} alt={item.name} />

                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    <p>₹{item.price} per item</p>

                    <div className="cart-quantity">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={16} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-right">
                    <strong>₹{item.price * item.quantity}</strong>

                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <h3>Order Summary</h3>

              <div className="cart-summary-row">
                <span>Subtotal</span>
                <span>₹{cartTotal}</span>
              </div>

              <div className="cart-summary-row">
                <span>Delivery Charges</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="cart-summary-total">
                <span>Total</span>
                <strong>₹{cartTotal}</strong>
              </div>

              <button
                type="button"
                className="cart-checkout-btn"
                onClick={() =>
                  alert("Checkout will be connected in the next step!")
                }
              >
                Proceed to Checkout
              </button>

              <button
                type="button"
                className="cart-clear-btn"
                onClick={clearCart}
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default Cart;