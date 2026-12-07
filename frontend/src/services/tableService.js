
const API_URL = "https://silver-spoon-restaurant.onrender.com/api/tables";

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Get all tables
export const fetchTables = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to fetch tables");
  }

  return data.tables || [];
};

// Add table
export const createTable = async (tableData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(tableData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to add table");
  }

  return data.table;
};

// Update table
export const updateTable = async (id, tableData) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(tableData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update table");
  }

  return data.table;
};

// Delete table
export const deleteTable = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete table");
  }

  return data;
};

// Get available tables
export const fetchAvailableTables = async (date, time, guests) => {
  const params = new URLSearchParams({
    date,
    time,
    guests: String(guests),
  });

  const response = await fetch(
    `${API_URL}/availability?${params.toString()}`,
    {
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to fetch available tables");
  }

  return data.tables || [];
};
