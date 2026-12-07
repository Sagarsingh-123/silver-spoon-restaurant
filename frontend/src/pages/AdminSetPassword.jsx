
import { useState } from "react";
import { ShieldCheck, Lock, Eye, EyeOff } from "lucide-react";
import "./AdminSetPassword.css";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/admin-management";

function AdminSetPassword({ token }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invitation link invalid hai.");
      return;
    }

    if (password.length < 12) {
      setError("Password kam se kam 12 characters ka hona chahiye.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Dono passwords match nahi kar rahe.");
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
        throw new Error(
          data.message || "Password set nahi ho paya."
        );
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-set-password-page">
      <div className="admin-set-password-card">
        <div className="admin-set-password-icon">
          <ShieldCheck size={35} />
        </div>

        <h1>Silver Spoon</h1>
        <p className="admin-set-password-subtitle">
          Client Admin Account Setup
        </p>

        {success ? (
          <div className="admin-password-success">
            <ShieldCheck size={38} />
            <h2>Password Set Successfully!</h2>
            <p>
              Your Client Admin account is now active. You can
              login using your email and new password.
            </p>

            <a href="#admin">Go to Admin Login</a>
          </div>
        ) : (
          <>
            <h2>Set Your Password</h2>
            <p className="admin-set-password-description">
              Create a secure password to activate your admin account.
            </p>

            <form onSubmit={handleSubmit}>
              <label htmlFor="admin-new-password">
                New Password
              </label>

              <div className="admin-password-input">
                <Lock size={18} />

                <input
                  id="admin-new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={12}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              <label htmlFor="admin-confirm-password">
                Confirm Password
              </label>

              <div className="admin-password-input">
                <Lock size={18} />

                <input
                  id="admin-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={12}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              <p className="admin-password-hint">
                Password must contain at least 12 characters.
              </p>

              {error && (
                <p className="admin-password-error">{error}</p>
              )}

              <button
                type="submit"
                className="admin-password-submit"
                disabled={loading}
              >
                {loading ? "Activating Account..." : "Set Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default AdminSetPassword;
