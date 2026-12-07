
import { useState } from "react";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import "./CustomerSetPassword.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/customer-auth";

function CustomerSetPassword({ token }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setSuccess(false);

    if (!token) {
      setMessage("Password setup link is invalid.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/set-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to set password.");
      }

      setSuccess(true);
      setMessage(data.message || "Password set successfully.");

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="customer-set-password-page">
      <div className="customer-set-password-card">

        <div className="password-logo">
          <Lock size={30} />
        </div>

        <h1>Set Your Password</h1>

        <p className="password-subtitle">
          Welcome to Silver Spoon Restaurant.
          Create a password to activate your customer account.
        </p>

        {message && (
          <div
            className={`password-message ${
              success ? "success" : "error"
            }`}
          >
            {success ? (
              <CheckCircle size={19} />
            ) : (
              <AlertCircle size={19} />
            )}

            <span>{message}</span>
          </div>
        )}

        {!success ? (
          <form onSubmit={handleSubmit}>

            <label htmlFor="new-password">
              New Password
            </label>

            <div className="password-input-wrapper">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            <label htmlFor="confirm-password">
              Confirm Password
            </label>

            <div className="password-input-wrapper">
              <input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            <p className="password-hint">
              Password must be at least 8 characters long.
            </p>

            <button
              type="submit"
              className="set-password-submit"
              disabled={loading}
            >
              {loading ? "Setting Password..." : "Set Password"}
            </button>

          </form>
        ) : (
          <button
            className="set-password-submit"
            onClick={() => {
              window.location.hash = "#customer-auth";
            }}
          >
            Continue to Login
          </button>
        )}

        <div className="password-footer">
          SILVER SPOON RESTAURANT
        </div>

      </div>
    </div>
  );
}

export default CustomerSetPassword;
