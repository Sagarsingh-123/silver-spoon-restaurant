const API_URL = "https://silver-spoon-restaurant.onrender.com/api/events";

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("adminToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

const readResponse = async (response, fallbackMessage) => {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || fallbackMessage);
  }

  return data;
};

// Create Event Enquiry
export const createEvent = async (formData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: formData.name,
      customerPhone: formData.phone,
      customerEmail: formData.email,
      eventType: formData.eventType,
      eventDate: formData.date,
      guests: Number(formData.guests),
      specialRequest: formData.message,
    }),
  });

  const data = await readResponse(response, "Unable to submit enquiry");
  return data.event;
};

// Fetch All Event Enquiries
export const fetchEvents = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders(),
  });

  const data = await readResponse(response, "Unable to fetch enquiries");
  return data.events;
};

// Update Enquiry Status
export const updateEventStatus = async (id, enquiryStatus) => {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ enquiryStatus }),
  });

  const data = await readResponse(response, "Unable to update enquiry");

  return {
    ...data.event,
    bookingUrl: data.bookingUrl,
  };
};

// Confirm or Cancel Final Event Booking
export const updateEventBookingStatus = async (
  id,
  bookingStatus,
  totalAmount,
  advanceAmount
) => {
  const response = await fetch(`${API_URL}/${id}/booking-status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({
      bookingStatus,
      totalAmount,
      advanceAmount,
    }),
  });

  const data = await readResponse(
    response,
    "Unable to update event booking"
  );

  return data.event;
};

// Delete Event Enquiry
export const deleteEvent = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  return readResponse(response, "Unable to delete enquiry");
};

// Fetch Event Details Using Booking Token
export const fetchEventByToken = async (token) => {
  const response = await fetch(
    `${API_URL}/booking/${encodeURIComponent(token)}`
  );

  const data = await readResponse(
    response,
    "Unable to load booking details"
  );

  return data.event;
};

// Submit Final Event Booking Details
export const submitFinalEventBooking = async (token, formData) => {
  const response = await fetch(
    `${API_URL}/booking/${encodeURIComponent(token)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerEmail: formData.customerEmail,
        eventTime: formData.eventTime,
        finalGuests: Number(formData.finalGuests),
        decorationDetails: formData.decorationDetails,
        foodPreferences: formData.foodPreferences,
        budget: formData.budget,
        finalSpecialRequest: formData.finalSpecialRequest,
      }),
    }
  );

  const data = await readResponse(
    response,
    "Unable to submit booking details"
  );

  return data.event;
};

// Create Event Advance Payment Order
export const createEventAdvancePaymentOrder = async (token) => {
  const response = await fetch(
    `${API_URL}/booking/${encodeURIComponent(token)}/payment-order`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  );

  return readResponse(response, "Unable to create payment order");
};

// Verify Event Advance Payment
export const verifyEventAdvancePayment = async (token, paymentData) => {
  const response = await fetch(
    `${API_URL}/booking/${encodeURIComponent(token)}/verify-payment`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(paymentData),
    }
  );

  return readResponse(response, "Payment verification failed");
};