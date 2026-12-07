
const API_URL = "https://silver-spoon-restaurant.onrender.com/api/reservations";

// Admin Authentication
const getAdminAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Customer Authentication
const getCustomerAuthHeaders = () => {
  const token = sessionStorage.getItem("customerToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Create Reservation (Public + Optional Customer Login)
export const createReservation = async (reservationData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getCustomerAuthHeaders(),
    },
    body: JSON.stringify(reservationData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to create reservation");
  }

  return data;
};

// Customer: Fetch My Reservations
export const fetchMyReservations = async () => {
  const response = await fetch(`${API_URL}/my-reservations`, {
    headers: {
      ...getCustomerAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to fetch your reservations");
  }

  return data.reservations || [];
};

// Customer: Cancel My Reservation
export const cancelMyReservation = async (id) => {
  const response = await fetch(`${API_URL}/${id}/cancel`, {
    method: "PUT",
    headers: {
      ...getCustomerAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to cancel reservation");
  }

  return data.reservation;
};

// Admin: Fetch All Reservations
export const fetchReservations = async () => {
  const response = await fetch(API_URL, {
    headers: {
      ...getAdminAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to fetch reservations");
  }

  return data.reservations;
};

// Admin: Update Reservation Status
export const updateReservationStatus = async (id, reservationStatus) => {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify({ reservationStatus }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update reservation");
  }

  return data.reservation;
};

// Admin: Delete Reservation
export const deleteReservation = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: {
      ...getAdminAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete reservation");
  }

  return data;
};
