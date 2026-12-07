const API_URL = "http://localhost:5000/api/analytics";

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