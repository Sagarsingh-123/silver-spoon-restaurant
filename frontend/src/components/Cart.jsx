
import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext.jsx";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Tag,
  X,
} from "lucide-react";
import {
  fetchSettings,
} from "../services/settingsService.js";
import {
  getPaymentConfiguration,
  createPaymentOrder,
  verifyPayment,
} from "../services/paymentService.js";
import "./Cart.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/orders";
const COUPON_API_URL = "https://silver-spoon-restaurant.onrender.com/api/coupons";

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });

function Cart() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    cartTotal,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderType, setOrderType] = useState("Dine-in");

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState(false);

  const [currency, setCurrency] = useState("INR");
  const [restaurantName, setRestaurantName] = useState("Silver Spoon");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [settings, paymentConfig] = await Promise.all([
          fetchSettings(),
          getPaymentConfiguration(),
        ]);

        if (settings?.currency) {
          setCurrency(settings.currency);
        }

        if (settings?.restaurantName) {
          setRestaurantName(settings.restaurantName);
        }

        const enabled = Boolean(
          paymentConfig?.onlinePaymentEnabled &&
          paymentConfig?.keyId
        );

        setOnlinePaymentEnabled(enabled);

        if (!enabled) {
          setPaymentMethod("COD");
        }
      } catch (err) {
        console.error("Settings Error:", err);
        setOnlinePaymentEnabled(false);
        setPaymentMethod("COD");
      }
    };

    loadSettings();
  }, []);

  useEffect(() => {
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponError("");
  }, [cartTotal]);

  const formatPrice = (price) => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(price);
    } catch {
      return `₹${price}`;
    }
  };

  const finalAmount = appliedCoupon
    ? Math.max(0, cartTotal - appliedCoupon.discount)
    : cartTotal;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Please enter a coupon code.");
      setCouponMessage("");
      return;
    }

    if (cartItems.length === 0) {
      setCouponError("Your cart is empty.");
      return;
    }

    setCouponLoading(true);
    setCouponError("");
    setCouponMessage("");

    try {
      const response = await fetch(`${COUPON_API_URL}/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          orderAmount: Number(cartTotal),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to apply coupon.");
      }

      setAppliedCoupon({
        couponCode: data.couponCode,
        discount: Number(data.discount),
      });

      setCouponCode(data.couponCode);
      setCouponMessage("Coupon applied successfully!");
      setCouponError("");
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || "Invalid coupon code.");
      setCouponMessage("");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("");
    setCouponError("");
  };

  const resetCheckout = () => {
    clearCart();

    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setOrderType("Dine-in");
    setPaymentMethod("COD");

    setCouponCode("");
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponError("");
  };

  const handleCODCheckout = async (orderData) => {
    const customerToken = sessionStorage.getItem("customerToken");

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(customerToken
          ? { Authorization: `Bearer ${customerToken}` }
          : {}),
      },
      body: JSON.stringify(orderData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to place order.");
    }

    setSuccess(
      `Your order has been placed successfully at ${restaurantName}! Please pay at the restaurant.`
    );

    resetCheckout();
  };

  const handleOnlineCheckout = async () => {
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      throw new Error(
        "Razorpay could not be loaded. Please check your internet connection."
      );
    }

    const paymentOrder = await createPaymentOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      orderType,
      items: cartItems.map((item) => ({
        name: item.name,
        quantity: Number(item.quantity),
      })),
      couponCode: appliedCoupon?.couponCode || "",
    });

    if (!paymentOrder?.keyId || !paymentOrder?.order?.id) {
      throw new Error("Invalid payment gateway response.");
    }

    return new Promise((resolve, reject) => {
      let paymentFinished = false;

      const razorpayOptions = {
        key: paymentOrder.keyId,
        amount: paymentOrder.order.amount,
        currency: paymentOrder.order.currency || "INR",
        name: restaurantName,
        description: "Restaurant Order Payment",
        order_id: paymentOrder.order.id,

        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: customerPhone.trim(),
        },

        notes: {
          restaurantOrderId: paymentOrder.restaurantOrderId,
        },

        theme: {
          color: "#b88645",
        },

        handler: async (razorpayResponse) => {
          try {
            const verification = await verifyPayment({
              razorpay_order_id: razorpayResponse.razorpay_order_id,
              razorpay_payment_id: razorpayResponse.razorpay_payment_id,
              razorpay_signature: razorpayResponse.razorpay_signature,
            });

            if (!verification.success) {
              throw new Error(
                verification.message || "Payment verification failed."
              );
            }

            paymentFinished = true;

            setSuccess(
              `Payment successful! Your order at ${restaurantName} has been confirmed.`
            );

            resetCheckout();
            resolve();
          } catch (err) {
            paymentFinished = true;
            reject(err);
          }
        },

        modal: {
          ondismiss: () => {
            if (!paymentFinished) {
              reject(
                new Error(
                  "Payment window closed. Your cart is still saved. You can try again."
                )
              );
            }
          },
        },
      };

      try {
        const razorpay = new window.Razorpay(razorpayOptions);

        razorpay.on("payment.failed", (response) => {
          if (!paymentFinished) {
            paymentFinished = true;

            reject(
              new Error(
                response?.error?.description ||
                  "Payment failed. Please try again."
              )
            );
          }
        });

        razorpay.open();
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleCheckout = async (e) => {
    e.preventDefault();

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (appliedCoupon && !appliedCoupon.couponCode) {
      setError("Please apply your coupon again.");
      return;
    }

    if (paymentMethod === "Razorpay" && !onlinePaymentEnabled) {
      setError("Online payment is currently unavailable.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const orderData = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        orderType,

        items: cartItems.map((item) => ({
          name: item.name,
          price: Number(item.price),
          quantity: Number(item.quantity),
        })),

        subtotalAmount: Number(cartTotal),
        couponCode: appliedCoupon?.couponCode || "",
        discountAmount: Number(appliedCoupon?.discount || 0),
        totalAmount: Number(finalAmount),

        orderStatus: "Pending",
        paymentStatus: "Pending",
      };

      if (paymentMethod === "Razorpay") {
        await handleOnlineCheckout();
      } else {
        await handleCODCheckout(orderData);
      }
    } catch (err) {
      console.error("Checkout Error:", err);
      setError(err.message || "Unable to complete checkout.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="cart-section" id="cart">
      <div className="container">
        <div className="cart-heading">
          <span className="cart-tag">YOUR ORDER</span>
          <h2>Your Shopping Cart</h2>
          <p>Review your delicious choices before ordering.</p>
        </div>

        {success && (
          <div className="cart-success-message">{success}</div>
        )}

        {error && (
          <div className="cart-error-message">{error}</div>
        )}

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
                    <p>{formatPrice(item.price)} per item</p>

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
                    <strong>
                      {formatPrice(item.price * item.quantity)}
                    </strong>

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
                <span>{formatPrice(cartTotal)}</span>
              </div>

              <div
                className="cart-summary-row"
                style={{
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                  marginTop: "18px",
                }}
              >
                <span>
                  <Tag size={16} style={{ verticalAlign: "middle" }} />{" "}
                  Apply Coupon
                </span>
              </div>

              {!appliedCoupon ? (
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    margin: "12px 0",
                    flexWrap: "wrap",
                  }}
                >
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value.toUpperCase());
                      setCouponError("");
                    }}
                    placeholder="Enter coupon code"
                    disabled={couponLoading || loading}
                    style={{
                      flex: "1",
                      minWidth: "150px",
                      padding: "12px",
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                      textTransform: "uppercase",
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || loading}
                    style={{
                      padding: "12px 18px",
                      border: "none",
                      borderRadius: "6px",
                      background: "#b88645",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    {couponLoading ? "Applying..." : "Apply"}
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px",
                    margin: "12px 0",
                    background: "#edf8ee",
                    borderRadius: "6px",
                    color: "#247a35",
                  }}
                >
                  <span>
                    <Tag size={15} />{" "}
                    <strong>{appliedCoupon.couponCode}</strong> applied
                  </span>

                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    disabled={loading}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#b42318",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <X size={16} />
                    Remove
                  </button>
                </div>
              )}

              {couponError && (
                <p style={{ color: "#c62828", fontSize: "14px" }}>
                  {couponError}
                </p>
              )}

              {couponMessage && (
                <p style={{ color: "#247a35", fontSize: "14px" }}>
                  {couponMessage}
                </p>
              )}

              {appliedCoupon && (
                <div className="cart-summary-row">
                  <span>Coupon Discount</span>
                  <strong style={{ color: "#247a35" }}>
                    - {formatPrice(appliedCoupon.discount)}
                  </strong>
                </div>
              )}

              <div className="cart-summary-row">
                <span>Delivery Charges</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="cart-summary-total">
                <span>Total</span>
                <strong>{formatPrice(finalAmount)}</strong>
              </div>
            </div>

            <div className="cart-checkout-form">
              <h3>Customer Details</h3>

              <form onSubmit={handleCheckout}>
                <div className="checkout-field">
                  <label htmlFor="customerName">Full Name</label>
                  <input
                    id="customerName"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className="checkout-field">
                  <label htmlFor="customerPhone">Phone Number</label>
                  <input
                    id="customerPhone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    pattern="[0-9]{10}"
                    maxLength="10"
                    required
                  />
                </div>

                <div className="checkout-field">
                  <label htmlFor="customerEmail">Email Address</label>
                  <input
                    id="customerEmail"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Enter your email (optional)"
                  />
                </div>

                <div className="checkout-field">
                  <label htmlFor="orderType">Order Type</label>
                  <select
                    id="orderType"
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value)}
                  >
                    <option value="Dine-in">Dine-in</option>
                    <option value="Takeaway">Takeaway</option>
                    <option value="Delivery">Delivery</option>
                  </select>
                </div>

                <div className="checkout-field">
                  <label htmlFor="paymentMethod">Payment Method</label>
                  <select
                    id="paymentMethod"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    disabled={loading}
                  >
                    <option value="COD">Pay at Restaurant (COD)</option>

                    {onlinePaymentEnabled && (
                      <option value="Razorpay">
                        Pay Online (Razorpay)
                      </option>
                    )}
                  </select>
                </div>

                <button
                  type="submit"
                  className="cart-checkout-btn"
                  disabled={loading || couponLoading}
                >
                  {loading
                    ? "Processing..."
                    : paymentMethod === "Razorpay"
                      ? `Pay Online - ${formatPrice(finalAmount)}`
                      : `Place Order - ${formatPrice(finalAmount)}`}
                </button>
              </form>

              <button
                type="button"
                className="cart-clear-btn"
                onClick={clearCart}
                disabled={loading}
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
