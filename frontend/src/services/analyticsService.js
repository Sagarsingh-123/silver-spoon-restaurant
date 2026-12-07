const API_URL = "https://silver-spoon-restaurant.onrender.com/api/analytics";

// Fetch Analytics Dashboard Data (Admin Only)
export const fetchAnalytics = async () => {
  const token = sessionStorage.getItem("adminToken");

  const response = await fetch(API_URL, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch analytics"
    );
  }

  return data.analytics;
};