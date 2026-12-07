
import { useState } from "react";
import { User, Mail, Phone, Lock } from "lucide-react";
import "./CustomerAuth.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/customer-auth";

function CustomerAuth() {
  const [isLogin, setIsLogin] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");
    setLoading(true);

    try {
      const endpoint = isLogin ? "login" : "signup";

      const payload = isLogin
        ? {
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          }
        : {
            name: formData.name.trim(),
            email: formData.email.trim().toLowerCase(),
            phone: formData.phone.trim(),
            password: formData.password,
          };

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (!data.token) {
        throw new Error("Authentication token was not received.");
      }

      const customerInfo = data.customer || data.user || data;

      const customerData = {
        id: customerInfo.id || customerInfo._id || "",
        name: customerInfo.name || formData.name || "",
        email: customerInfo.email || formData.email || "",
        phone: customerInfo.phone || formData.phone || "",
      };

      sessionStorage.setItem("customerToken", data.token);
      sessionStorage.setItem("customer", JSON.stringify(customerData));

      setMessage(
        data.message ||
          (isLogin
            ? "Login successful!"
            : "Account created successfully!")
      );

      setMessageType("success");

      setTimeout(() => {
        window.location.hash = "#customer-profile";
      }, 700);
    } catch (error) {
      setMessage(error.message || "Unable to continue.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setMessage("");
    setMessageType("");

    setFormData({
      name: "",
      email: "",
      phone: "",
      password: "",
    });
  };

  return (
    <div className="customer-auth-page">
      <div className="customer-auth-card">
        <h1>Silver Spoon</h1>

        <p className="auth-subtitle">
          {isLogin
            ? "Welcome Back! Login to continue"
            : "Create your customer account"}
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={isLogin ? "active" : ""}
            onClick={() => switchMode(true)}
          >
            Login
          </button>

          <button
            type="button"
            className={!isLogin ? "active" : ""}
            onClick={() => switchMode(false)}
          >
            Signup
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <div className="auth-input">
                <User size={18} />

                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="auth-input">
                <Phone size={18} />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  required
                />
              </div>
            </>
          )}

          <div className="auth-input">
            <Mail size={18} />

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-input">
            <Lock size={18} />

            <input
              type="password"
              name="password"
              placeholder="Password (minimum 8 characters)"
              value={formData.password}
              onChange={handleChange}
              minLength={8}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
            />
          </div>

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Login"
                : "Create Account"}
          </button>
        </form>

        {message && (
          <p
            className={`auth-message ${
              messageType === "error" ? "error" : "success"
            }`}
          >
            {message}
          </p>
        )}

        <p className="auth-footer">
          By continuing, you agree to our Terms & Privacy Policy.
        </p>

        <a href="#home" className="auth-back-home">
          Back to Home
        </a>
      </div>
    </div>
  );
}

export default CustomerAuth;
