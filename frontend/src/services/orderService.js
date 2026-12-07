
const API_URL = "https://silver-spoon-restaurant.onrender.com/api/orders";

// Get Admin Token
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Fetch all orders (Admin Only)
export const fetchOrders = async () => {
  const response = await fetch(API_URL, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch orders");
  }

  return response.json();
};

// Create new order (Customer Token Included)
export const createOrder = async (orderData) => {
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
    throw new Error(data.message || "Failed to create order");
  }

  return data;
};

// Update order (Admin Only)
export const updateOrder = async (id, orderData) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(orderData),
  });

  if (!response.ok) {
    throw new Error("Failed to update order");
  }

  return response.json();
};

// Delete order (Admin Only)
export const deleteOrder = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error("Failed to delete order");
  }

  return response.json();
};
