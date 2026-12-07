const API_URL = "https://silver-spoon-restaurant.onrender.com/api/reviews";

// Admin Authentication Header
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Fetch all reviews for Admin
export const fetchReviews = async () => {
  const response = await fetch(API_URL, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch reviews");
  }

  return data;
};

// Fetch only approved reviews for Website (Public)
export const fetchPublicReviews = async () => {
  const response = await fetch(`${API_URL}/public`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch public reviews");
  }

  return data;
};

// Submit customer review (Public)
export const createReview = async (reviewData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(reviewData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to submit review");
  }

  return data;
};

// Update review status (Admin)
export const updateReviewStatus = async (id, reviewStatus) => {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ reviewStatus }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update review");
  }

  return data;
};

// Delete review (Admin)
export const deleteReview = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete review");
  }

  return data;
};