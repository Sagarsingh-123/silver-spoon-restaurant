const API_URL = "http://localhost:5000/api/menu";

// Fetch all menu items
export const fetchMenuItems = async () => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch menu items");
  }

  return response.json();
};

// Add a new menu item
export const addMenuItem = async (menuItem) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(menuItem),
  });

  if (!response.ok) {
    throw new Error("Failed to add menu item");
  }

  return response.json();
};

// Update a menu item
export const updateMenuItem = async (id, menuItem) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(menuItem),
  });

  if (!response.ok) {
    throw new Error("Failed to update menu item");
  }

  return response.json();
};

// Delete a menu item
export const deleteMenuItem = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete menu item");
  }

  return response.json();
};