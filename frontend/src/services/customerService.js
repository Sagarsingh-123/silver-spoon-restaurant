const API_URL = "https://silver-spoon-restaurant.onrender.com/api/customers";

// Admin Authentication Headers
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return {
    "Content-Type": "application/json",
    Authorization: token ? `Bearer ${token}` : "",
  };
};

// Fetch All Customers
export const fetchCustomers = async () => {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to fetch customers");
  }

  return Array.isArray(data) ? data : data.customers || [];
};

// Admin Creates Customer
export const createCustomer = async (customerData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: customerData.name,
      email: customerData.email,
      phone: customerData.phone,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to create customer");
  }

  return data;
};