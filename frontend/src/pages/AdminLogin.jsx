import { useState } from "react";
import {
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  KeyRound,
} from "lucide-react";
import "./AdminLogin.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api";

function AdminLogin({ onLoginSuccess }) {
  const [mode, setMode] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      sessionStorage.setItem("adminToken", data.token);
      sessionStorage.setItem(
        "adminDetails",
        JSON.stringify(data.admin)
      );

      onLoginSuccess();
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Backend connection failed. Check your server."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Send OTP
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send OTP");
      }

      setMode("reset");
      setMessage(
        "If this email is registered, an OTP has been sent. Please check your Gmail."
      );
    } catch (err) {
      setError(err.message || "Unable to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (otp.length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    if (newPassword.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            otp,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Password reset failed");
      }

      setMessage("Password reset successful! Please login.");
      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");

      setMode("login");
    } catch (err) {
      setError(err.message || "Password reset failed");
    } finally {
      setLoading(false);
    }
  };

  const goToLogin = () => {
    setMode("login");
    setError("");
    setMessage("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <div className="admin-login-icon">
          {mode === "login" ? (
            <LockKeyhole size={32} />
          ) : (
            <KeyRound size={32} />
          )}
        </div>

        <h1>Silver Spoon</h1>

        <p className="admin-login-subtitle">
          {mode === "login"
            ? "Restaurant Admin Panel"
            : mode === "forgot"
            ? "Forgot Your Password?"
            : "Reset Your Password"}
        </p>

        {mode === "login" && (
          <form onSubmit={handleLogin}>
            <label>Email Address</label>

            <div className="admin-input-group">
              <Mail size={19} />

              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>

            <div className="admin-input-group">
              <LockKeyhole size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            <button
              type="button"
              className="forgot-password-link"
              onClick={() => {
                setMode("forgot");
                setError("");
                setMessage("");
              }}
            >
              Forgot Password?
            </button>

            <button
              type="submit"
              className="admin-login-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login to Dashboard"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgotPassword}>
            <p className="forgot-password-info">
              Enter your registered admin Gmail address.
              We will send you a 6-digit OTP.
            </p>

            <label>Email Address</label>

            <div className="admin-input-group">
              <Mail size={19} />

              <input
                type="email"
                placeholder="Enter registered Gmail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="admin-login-button"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>

            <button
              type="button"
              className="back-login-link"
              onClick={goToLogin}
            >
              <ArrowLeft size={16} /> Back to Login
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleResetPassword}>
            <p className="forgot-password-info">
              Enter the OTP sent to your registered Gmail
              and create a new password.
            </p>

            <label>6-Digit OTP</label>

            <div className="admin-input-group">
              <KeyRound size={19} />

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                required
              />
            </div>

            <label>New Password</label>

            <div className="admin-input-group">
              <LockKeyhole size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 12 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <label>Confirm New Password</label>

            <div className="admin-input-group">
              <LockKeyhole size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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

            <button
              type="submit"
              className="admin-login-button"
              disabled={loading}
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>

            <button
              type="button"
              className="back-login-link"
              onClick={goToLogin}
            >
              <ArrowLeft size={16} /> Back to Login
            </button>
          </form>
        )}

        {error && (
          <p className="admin-login-error">{error}</p>
        )}

        {message && (
          <p className="admin-login-success">{message}</p>
        )}

        <p className="admin-login-footer">
          Authorized Admin Access Only
        </p>

        <button
          type="button"
          className="back-to-website"
          onClick={() => {
            window.location.hash = "";
          }}
        >
          Back to Website
        </button>

      </div>
    </div>
  );
}

export default AdminLogin;