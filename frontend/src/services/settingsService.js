
const API_URL = "https://silver-spoon-restaurant.onrender.com/api/settings";

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Safely parse API response
const parseResponse = async (response) => {
  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Server returned an invalid response (${response.status}). Check API URL and backend routes.`
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

// Get Restaurant Settings
export const fetchSettings = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders(),
  });

  const data = await parseResponse(response);
  return data.settings;
};

// Update Restaurant Settings
export const updateSettings = async (settings) => {
  const response = await fetch(API_URL, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(settings),
  });

  const data = await parseResponse(response);
  return data.settings;
};

// Get Owner's Razorpay Gateway Settings
export const fetchPaymentGatewaySettings = async () => {
  const response = await fetch(`${API_URL}/payment-gateway`, {
    headers: getAuthHeaders(),
  });

  const data = await parseResponse(response);

  return data.paymentGateway;
};

// Save Owner's Razorpay Gateway Settings
export const updatePaymentGatewaySettings = async (settings) => {
  const response = await fetch(`${API_URL}/payment-gateway`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(settings),
  });

  const data = await parseResponse(response);

  return data.paymentGateway;
};
