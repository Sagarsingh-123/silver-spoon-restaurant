import { useEffect, useState } from "react";
import { ShieldCheck, LoaderCircle } from "lucide-react";

const API_URL = "https://silver-spoon-restaurant.onrender.com/api/admin-management";

function OwnerTransferAcceptance({ token }) {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState(
    "Verifying ownership transfer..."
  );

  useEffect(() => {
    let active = true;

    const acceptTransfer = async () => {
      try {
        const response = await fetch(
          `${API_URL}/ownership/accept`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Ownership transfer failed."
          );
        }

        if (!active) return;

        // Old admin session must not remain active in this browser.
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminDetails");

        setStatus("success");
        setMessage(data.message);
      } catch (error) {
        if (!active) return;

        setStatus("error");
        setMessage(
          error.message || "Unable to verify ownership transfer."
        );
      }
    };

    if (token) {
      acceptTransfer();
    } else {
      setStatus("error");
      setMessage("Ownership confirmation token is missing.");
    }

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#f5f6f3",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          padding: "38px 30px",
          background: "#fff",
          borderRadius: "14px",
          textAlign: "center",
          boxShadow: "0 8px 35px rgba(0,0,0,0.08)",
        }}
      >
        <ShieldCheck
          size={48}
          color={status === "error" ? "#b42318" : "#9b762f"}
        />

        <h1 style={{ color: "#173b2c", marginTop: "18px" }}>
          Silver Spoon Restaurant
        </h1>

        <h2>
          {status === "loading"
            ? "Verifying Transfer"
            : status === "success"
              ? "Ownership Transferred"
              : "Transfer Could Not Be Completed"}
        </h2>

        {status === "loading" && (
          <LoaderCircle
            size={25}
            className="owner-transfer-loader"
          />
        )}

        <p style={{ color: "#555", lineHeight: 1.7 }}>
          {message}
        </p>

        {status === "success" && (
          <button
            type="button"
            onClick={() => {
              window.location.hash = "#admin";
            }}
            style={{
              marginTop: "18px",
              padding: "13px 24px",
              border: "none",
              borderRadius: "7px",
              background: "#173b2c",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Continue to Admin Login
          </button>
        )}

        {status === "error" && (
          <button
            type="button"
            onClick={() => {
              window.location.hash = "#admin";
            }}
            style={{
              marginTop: "18px",
              padding: "13px 24px",
              border: "none",
              borderRadius: "7px",
              background: "#173b2c",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Back to Website
          </button>
        )}
      </div>
    </div>
  );
}

export default OwnerTransferAcceptance;