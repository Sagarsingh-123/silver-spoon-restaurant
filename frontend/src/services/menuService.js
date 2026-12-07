const API_URL = "https://silver-spoon-restaurant.onrender.com/api/menu";

// Get Admin JWT Token
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Fetch all menu items (Public)
export const fetchMenuItems = async () => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch menu items");
  }

  return response.json();
};

// Add a new menu item (Admin Only)
export const addMenuItem = async (menuItem) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(menuItem),
  });

  if (!response.ok) {
    throw new Error("Failed to add menu item");
  }

  return response.json();
};

// Update a menu item (Admin Only)
export const updateMenuItem = async (id, menuItem) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(menuItem),
  });

  if (!response.ok) {
    throw new Error("Failed to update menu item");
  }

  return response.json();
};

// Delete a menu item (Admin Only)
export const deleteMenuItem = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error("Failed to delete menu item");
  }

  return response.json();
};