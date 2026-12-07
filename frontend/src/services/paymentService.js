
const API_URL = "https://silver-spoon-restaurant.onrender.com/api/payments";

// Get Payment Gateway Configuration
export const getPaymentConfiguration = async () => {
  const response = await fetch(`${API_URL}/config`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch payment configuration"
    );
  }

  return data;
};

// Create Razorpay Payment Order
export const createPaymentOrder = async (orderData) => {
  const token = sessionStorage.getItem("customerToken");

  const response = await fetch(`${API_URL}/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create payment order");
  }

  return data;
};

// Verify Razorpay Payment
export const verifyPayment = async (paymentData) => {
  const response = await fetch(`${API_URL}/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(paymentData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Payment verification failed");
  }

  return data;
};
