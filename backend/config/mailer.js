// backend/config/mailer.js

import nodemailer from "nodemailer";

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("Email configuration is missing");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
};

const sendEmail = async (options) => {
  const transporter = createTransporter();

  return transporter.sendMail({
    from: `"Silver Spoon Restaurant" <${process.env.EMAIL_USER}>`,
    ...options,
  });
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const adminEmail = () =>
  process.env.ADMIN_EMAIL || process.env.EMAIL_USER;

// 1. Forgot Password OTP
export const sendResetOtp = async (email, otp) => {
  await sendEmail({
    to: email,
    subject: "Silver Spoon Admin Password Reset OTP",
    text: `Your password reset OTP is ${otp}. It is valid for 5 minutes. Do not share it.`,
    html: `
      <div style="font-family:Arial;padding:20px;">
        <h2>Silver Spoon Restaurant</h2>
        <h3>Password Reset Request</h3>
        <h1 style="color:#b8860b;letter-spacing:5px;">${escapeHtml(otp)}</h1>
        <p>This OTP is valid for 5 minutes. Do not share it.</p>
      </div>
    `,
  });
};

// 2. New Order Notification to Admin
export const sendOrderNotification = async (order, recipient) => {
  const itemsText = order.items
    .map(
      (item) =>
        `${item.name} x ${item.quantity} = Rs. ${item.price * item.quantity}`
    )
    .join("\n");

  const itemsHtml = order.items
    .map(
      (item) => `
        <tr>
          <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.name)}</td>
          <td style="padding:8px;border:1px solid #ddd;">${item.quantity}</td>
          <td style="padding:8px;border:1px solid #ddd;">Rs. ${item.price}</td>
          <td style="padding:8px;border:1px solid #ddd;">Rs. ${item.price * item.quantity}</td>
        </tr>
      `
    )
    .join("");

  await sendEmail({
    to: recipient,
    subject: "New Food Order Received - Silver Spoon",
    text: `
New food order received!

Customer: ${order.customerName}
Phone: ${order.customerPhone}
Email: ${order.customerEmail || "Not provided"}
Order Type: ${order.orderType}

${itemsText}

Total: Rs. ${order.totalAmount}
Payment Status: ${order.paymentStatus}
Order Status: ${order.orderStatus}
    `,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;padding:20px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>New Food Order Received!</h3>
        <p><b>Customer:</b> ${escapeHtml(order.customerName)}</p>
        <p><b>Phone:</b> ${escapeHtml(order.customerPhone)}</p>
        <p><b>Email:</b> ${escapeHtml(order.customerEmail || "Not provided")}</p>
        <p><b>Order Type:</b> ${escapeHtml(order.orderType)}</p>
        <table style="width:100%;border-collapse:collapse;text-align:left;">
          <thead>
            <tr>
              <th style="padding:8px;border:1px solid #ddd;">Item</th>
              <th style="padding:8px;border:1px solid #ddd;">Qty</th>
              <th style="padding:8px;border:1px solid #ddd;">Price</th>
              <th style="padding:8px;border:1px solid #ddd;">Total</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <h3>Total Amount: Rs. ${order.totalAmount}</h3>
        <p>Payment Status: ${escapeHtml(order.paymentStatus)}</p>
        <p>Order Status: ${escapeHtml(order.orderStatus)}</p>
      </div>
    `,
  });
};

// 3. Customer Order Status Email
export const sendCustomerOrderStatusNotification = async (order) => {
  if (!order.customerEmail) {
    throw new Error("Customer email is missing");
  }

  const messages = {
    Confirmed: "Your order has been confirmed!",
    Preparing: "Your delicious food is being prepared.",
    Ready: "Your order is ready!",
    Delivered: "Your order has been delivered. Enjoy your meal!",
    Cancelled: "Unfortunately, your order has been cancelled.",
  };

  const message =
    messages[order.orderStatus] ||
    `Your order status is now ${order.orderStatus}.`;

  await sendEmail({
    to: order.customerEmail,
    subject: `Silver Spoon - Order ${order.orderStatus}`,
    text: `Hello ${order.customerName},

${message}

Order Total: Rs. ${order.totalAmount}
Order Status: ${order.orderStatus}

Thank you for choosing Silver Spoon Restaurant!`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(order.customerName)},</h3>
        <p>${escapeHtml(message)}</p>
        <p><b>Order Total:</b> Rs. ${order.totalAmount}</p>
        <p><b>Order Status:</b> ${escapeHtml(order.orderStatus)}</p>
        <p>Thank you for choosing Silver Spoon Restaurant!</p>
      </div>
    `,
  });
};

// 4. New Reservation Notification to Admin
export const sendReservationAdminNotification = async (reservation) => {
  const recipient = adminEmail();
  if (!recipient) throw new Error("Admin email is not configured");

  await sendEmail({
    to: recipient,
    subject: "New Reservation Request - Silver Spoon",
    text: `
Reservation ID: ${reservation.reservationId || "Not available"}
Customer: ${reservation.customerName}
Phone: ${reservation.customerPhone}
Email: ${reservation.customerEmail || "Not provided"}
Guests: ${reservation.guests}
Date: ${reservation.reservationDate}
Time: ${reservation.reservationTime}
Special Request: ${reservation.specialRequest || "None"}
    `,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>New Reservation Request</h3>
        <p><b>Reservation ID:</b> ${escapeHtml(reservation.reservationId || "Not available")}</p>
        <p><b>Customer:</b> ${escapeHtml(reservation.customerName)}</p>
        <p><b>Phone:</b> ${escapeHtml(reservation.customerPhone)}</p>
        <p><b>Email:</b> ${escapeHtml(reservation.customerEmail || "Not provided")}</p>
        <p><b>Guests:</b> ${reservation.guests}</p>
        <p><b>Date:</b> ${escapeHtml(reservation.reservationDate)}</p>
        <p><b>Time:</b> ${escapeHtml(reservation.reservationTime)}</p>
        <p><b>Special Request:</b> ${escapeHtml(reservation.specialRequest || "None")}</p>
      </div>
    `,
  });
};

// 5. Reservation Received Email to Customer
export const sendReservationReceivedEmail = async (reservation) => {
  if (!reservation.customerEmail) return;

  await sendEmail({
    to: reservation.customerEmail,
    subject: "Reservation Request Received - Silver Spoon",
    text: `Hello ${reservation.customerName},

We have received your reservation request.

Reservation ID: ${reservation.reservationId || "Not available"}
Date: ${reservation.reservationDate}
Time: ${reservation.reservationTime}
Guests: ${reservation.guests}
Status: Pending

Our team will notify you once your reservation is confirmed.

Thank you for choosing Silver Spoon Restaurant!`,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(reservation.customerName)},</h3>
        <p>We have received your reservation request successfully.</p>
        <p><b>Reservation ID:</b> ${escapeHtml(reservation.reservationId || "Not available")}</p>
        <p><b>Date:</b> ${escapeHtml(reservation.reservationDate)}</p>
        <p><b>Time:</b> ${escapeHtml(reservation.reservationTime)}</p>
        <p><b>Guests:</b> ${reservation.guests}</p>
        <p><b>Status:</b> Pending</p>
        <p>Our team will notify you once your reservation is confirmed.</p>
      </div>
    `,
  });
};

// 6. Reservation Status Email to Customer
export const sendReservationStatusEmail = async (reservation) => {
  if (!reservation.customerEmail) return;

  const messages = {
    Confirmed: "Great news! Your reservation has been confirmed.",
    Rejected: "Unfortunately, we are unable to accept your reservation request.",
    Completed: "Your reservation has been marked as completed. Thank you for visiting us!",
    Pending: "Your reservation is now pending.",
    Cancelled: "Your reservation has been cancelled successfully. We hope to serve you another time.",
  };

  const message =
    messages[reservation.reservationStatus] ||
    `Your reservation status is now ${reservation.reservationStatus}.`;

  await sendEmail({
    to: reservation.customerEmail,
    subject: `Reservation ${reservation.reservationStatus} - Silver Spoon`,
    text: `Hello ${reservation.customerName},

${message}

Reservation ID: ${reservation.reservationId || "Not available"}
Date: ${reservation.reservationDate}
Time: ${reservation.reservationTime}
Guests: ${reservation.guests}
Status: ${reservation.reservationStatus}

Thank you for choosing Silver Spoon Restaurant!`,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(reservation.customerName)},</h3>
        <p>${escapeHtml(message)}</p>
        <p><b>Reservation ID:</b> ${escapeHtml(reservation.reservationId || "Not available")}</p>
        <p><b>Date:</b> ${escapeHtml(reservation.reservationDate)}</p>
        <p><b>Time:</b> ${escapeHtml(reservation.reservationTime)}</p>
        <p><b>Guests:</b> ${reservation.guests}</p>
        <p><b>Status:</b> ${escapeHtml(reservation.reservationStatus)}</p>
      </div>
    `,
  });
};

// 7. Customer Reservation Cancellation Notification to Admin
export const sendReservationCancellationAdminNotification = async (reservation) => {
  const recipient = adminEmail();
  if (!recipient) throw new Error("Admin email is not configured");

  await sendEmail({
    to: recipient,
    subject: "Reservation Cancelled by Customer - Silver Spoon",
    text: `
A customer has cancelled their reservation.

Reservation ID: ${reservation.reservationId || "Not available"}
Customer: ${reservation.customerName}
Phone: ${reservation.customerPhone}
Email: ${reservation.customerEmail || "Not provided"}
Guests: ${reservation.guests}
Date: ${reservation.reservationDate}
Time: ${reservation.reservationTime}
Previously Assigned Table: ${reservation.tableNumber || "No table was assigned"}
Special Request: ${reservation.specialRequest || "None"}
Current Status: Cancelled

The assigned table, if any, has been released.
    `,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3 style="color:#c62828;">Reservation Cancelled by Customer</h3>
        <p><b>Reservation ID:</b> ${escapeHtml(reservation.reservationId || "Not available")}</p>
        <p><b>Customer:</b> ${escapeHtml(reservation.customerName)}</p>
        <p><b>Phone:</b> ${escapeHtml(reservation.customerPhone)}</p>
        <p><b>Email:</b> ${escapeHtml(reservation.customerEmail || "Not provided")}</p>
        <p><b>Guests:</b> ${reservation.guests}</p>
        <p><b>Date:</b> ${escapeHtml(reservation.reservationDate)}</p>
        <p><b>Time:</b> ${escapeHtml(reservation.reservationTime)}</p>
        <p><b>Previously Assigned Table:</b> ${escapeHtml(reservation.tableNumber || "No table was assigned")}</p>
        <p><b>Special Request:</b> ${escapeHtml(reservation.specialRequest || "None")}</p>
        <p style="color:#c62828;"><b>Current Status: Cancelled</b></p>
        <p>The assigned table, if any, has been released.</p>
      </div>
    `,
  });
};

// 8. New Event Enquiry Notification to Admin
export const sendEventAdminNotification = async (event) => {
  const recipient = adminEmail();
  if (!recipient) throw new Error("Admin email is not configured");

  await sendEmail({
    to: recipient,
    subject: "New Event Enquiry - Silver Spoon",
    text: `
A new event enquiry has been received.

Customer: ${event.customerName}
Phone: ${event.customerPhone}
Email: ${event.customerEmail}
Event: ${event.eventType}
Date: ${event.eventDate}
Expected Guests: ${event.guests}
Special Request: ${event.specialRequest || "None"}

Please check your Admin Dashboard.
    `,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>New Event Enquiry</h3>
        <p><b>Customer:</b> ${escapeHtml(event.customerName)}</p>
        <p><b>Phone:</b> ${escapeHtml(event.customerPhone)}</p>
        <p><b>Email:</b> ${escapeHtml(event.customerEmail)}</p>
        <p><b>Event:</b> ${escapeHtml(event.eventType)}</p>
        <p><b>Date:</b> ${escapeHtml(event.eventDate)}</p>
        <p><b>Expected Guests:</b> ${event.guests}</p>
        <p><b>Special Request:</b> ${escapeHtml(event.specialRequest || "None")}</p>
        <p>Please check your Admin Dashboard.</p>
      </div>
    `,
  });
};

// 9. Event Enquiry Received Email to Customer
export const sendEventEnquiryReceivedEmail = async (event) => {
  if (!event.customerEmail) return;

  await sendEmail({
    to: event.customerEmail,
    subject: "We Received Your Event Enquiry - Silver Spoon",
    text: `Hello ${event.customerName},

We have received your event enquiry.

Event: ${event.eventType}
Date: ${event.eventDate}
Expected Guests: ${event.guests}
Status: Pending

Our team will contact you after reviewing your enquiry.

Thank you for choosing Silver Spoon Restaurant!`,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(event.customerName)},</h3>
        <p>We have received your event enquiry successfully.</p>
        <p><b>Event:</b> ${escapeHtml(event.eventType)}</p>
        <p><b>Date:</b> ${escapeHtml(event.eventDate)}</p>
        <p><b>Expected Guests:</b> ${event.guests}</p>
        <p><b>Status:</b> Pending</p>
        <p>Our team will contact you after reviewing your enquiry.</p>
        <p>Thank you for choosing Silver Spoon Restaurant!</p>
      </div>
    `,
  });
};

// 10. Event Booking Link Email to Customer
export const sendEventBookingLinkEmail = async (event, bookingUrl) => {
  if (!event.customerEmail) return;

  await sendEmail({
    to: event.customerEmail,
    subject: "Your Event Enquiry Has Been Accepted - Silver Spoon",
    text: `Hello ${event.customerName},

Good news! Your event enquiry has been accepted.

Event: ${event.eventType}
Date: ${event.eventDate}

Complete your event booking details using this link:
${bookingUrl}

Our team will review your final details and confirm the booking.

Silver Spoon Restaurant`,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(event.customerName)},</h3>
        <p>Good news! Your event enquiry has been accepted.</p>
        <p><b>Event:</b> ${escapeHtml(event.eventType)}</p>
        <p><b>Date:</b> ${escapeHtml(event.eventDate)}</p>
        <p>Please use the link below to complete your event booking details:</p>
        <p>
          <a href="${escapeHtml(bookingUrl)}"
             style="display:inline-block;background:#9b762f;color:white;padding:12px 20px;text-decoration:none;border-radius:5px;">
            Complete Event Booking
          </a>
        </p>
        <p>Our team will review your details and confirm your booking.</p>
      </div>
    `,
  });
};

// 11. Event Booking Status Email to Customer
export const sendEventBookingStatusEmail = async (event) => {
  if (!event.customerEmail) return;

  const isConfirmed = event.bookingStatus === "Confirmed";

  const message = isConfirmed
    ? "Your event booking has been confirmed by our team."
    : "Your event booking has been cancelled. Please contact our team if you need assistance.";

  const bookingUrl = event.bookingToken
    ? `${(process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "")}/#event-booking/${event.bookingToken}`
    : "";

  await sendEmail({
    to: event.customerEmail,
    subject: `Event Booking ${event.bookingStatus} - Silver Spoon`,
    text: `Hello ${event.customerName},

${message}

Event: ${event.eventType}
Date: ${event.eventDate}
Event Time: ${event.eventTime || "Not provided"}
Total Amount: Rs. ${event.totalAmount}
Advance Amount: Rs. ${event.advanceAmount}
Payment Status: ${event.paymentStatus}

${bookingUrl ? `View your booking: ${bookingUrl}` : ""}

Silver Spoon Restaurant`,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(event.customerName)},</h3>
        <p>${escapeHtml(message)}</p>
        <p><b>Event:</b> ${escapeHtml(event.eventType)}</p>
        <p><b>Date:</b> ${escapeHtml(event.eventDate)}</p>
        <p><b>Event Time:</b> ${escapeHtml(event.eventTime || "Not provided")}</p>
        <p><b>Total Amount:</b> Rs. ${event.totalAmount}</p>
        <p><b>Advance Amount:</b> Rs. ${event.advanceAmount}</p>
        <p><b>Payment Status:</b> ${escapeHtml(event.paymentStatus)}</p>
        ${bookingUrl ? `<p><a href="${escapeHtml(bookingUrl)}">View Your Booking</a></p>` : ""}
      </div>
    `,
  });
};

// 12. Event Advance Payment Success Email
export const sendEventPaymentSuccessEmail = async (
  event,
  recipient,
  isAdmin = false
) => {
  if (!recipient) return;

  await sendEmail({
    to: recipient,
    subject: isAdmin
      ? "Event Advance Payment Received - Silver Spoon"
      : "Your Event Advance Payment Was Successful - Silver Spoon",
    text: `
${isAdmin ? "An event advance payment has been received." : `Hello ${event.customerName}, your event advance payment was successful.`}

Customer: ${event.customerName}
Phone: ${event.customerPhone}
Email: ${event.customerEmail}
Event: ${event.eventType}
Date: ${event.eventDate}
Advance Paid: Rs. ${event.advanceAmount}
Payment ID: ${event.paymentId}
Payment Status: Paid

Silver Spoon Restaurant
    `,
    html: `
      <div style="font-family:Arial;padding:20px;max-width:600px;margin:auto;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>${isAdmin ? "Event Advance Payment Received" : `Hello ${escapeHtml(event.customerName)}, Payment Successful!`}</h3>
        <p>${isAdmin ? "A customer has completed the event advance payment." : "Your event advance payment has been received successfully."}</p>
        <p><b>Customer:</b> ${escapeHtml(event.customerName)}</p>
        <p><b>Phone:</b> ${escapeHtml(event.customerPhone)}</p>
        <p><b>Event:</b> ${escapeHtml(event.eventType)}</p>
        <p><b>Date:</b> ${escapeHtml(event.eventDate)}</p>
        <p><b>Advance Paid:</b> Rs. ${event.advanceAmount}</p>
        <p><b>Payment ID:</b> ${escapeHtml(event.paymentId)}</p>
        <p><b>Payment Status:</b> Paid</p>
        <p>Thank you for choosing Silver Spoon Restaurant!</p>
      </div>
    `,
  });
};

// 13. Customer Account Password Setup Invitation
export const sendCustomerPasswordSetupEmail = async (customer, setupUrl) => {
  if (!customer?.email) {
    throw new Error("Customer email is missing");
  }

  if (!setupUrl) {
    throw new Error("Password setup URL is missing");
  }

  await sendEmail({
    to: customer.email,
    subject: "Your Silver Spoon Customer Account Is Ready",
    text: `Hello ${customer.name},

Your customer account has been created by Silver Spoon Restaurant.

To activate your account, please create your password using the link below:

${setupUrl}

For security, this link is valid for a limited time and can only be used once.

If you did not expect this invitation, you can ignore this email.

Thank you,
Silver Spoon Restaurant`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:10px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(customer.name)},</h3>
        <p>Your customer account has been created successfully by Silver Spoon Restaurant.</p>
        <p>To activate your account, create your personal password by clicking below:</p>
        <p style="margin:25px 0;">
          <a
            href="${escapeHtml(setupUrl)}"
            style="display:inline-block;background:#9b762f;color:#fff;padding:13px 22px;text-decoration:none;border-radius:6px;font-weight:bold;"
          >
            Set My Password
          </a>
        </p>
        <p><b>Security notice:</b> This link is valid for a limited time and can only be used once.</p>
        <p>If you did not expect this invitation, you can safely ignore this email.</p>
        <hr style="border:none;border-top:1px solid #eee;margin:25px 0;" />
        <p style="color:#777;font-size:13px;">
          Thank you for choosing Silver Spoon Restaurant!
        </p>
      </div>
    `,
  });
};

// 14. Review Invitation Email after Order Delivery
export const sendReviewInvitationEmail = async (order, reviewUrl) => {
  if (!order?.customerEmail) {
    throw new Error("Customer email is missing");
  }

  if (!reviewUrl) {
    throw new Error("Review URL is missing");
  }

  await sendEmail({
    to: order.customerEmail,
    subject: "How Was Your Experience? - Silver Spoon Restaurant",
    text: `Hello ${order.customerName},

Your order has been delivered successfully. We hope you enjoyed your meal!

We would love to hear about your experience. Please share your feedback using the link below:

${reviewUrl}

Thank you for choosing Silver Spoon Restaurant!`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:10px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(order.customerName)},</h3>
        <p>Your order has been delivered successfully. We hope you enjoyed your meal!</p>
        <p>Your feedback helps us improve and serve you better. Please take a moment to share your experience.</p>
        <p style="margin:25px 0;">
          <a href="${escapeHtml(reviewUrl)}"
             style="display:inline-block;background:#9b762f;color:#fff;padding:13px 22px;text-decoration:none;border-radius:6px;font-weight:bold;">
            Write a Review
          </a>
        </p>
        <p>Thank you for choosing Silver Spoon Restaurant!</p>
      </div>
    `,
  });
};

// 15. Review Submission Thank-You Email
export const sendReviewThankYouEmail = async (review) => {
  if (!review?.customerEmail) return;

  await sendEmail({
    to: review.customerEmail,
    subject: "Thank You for Your Feedback - Silver Spoon Restaurant",
    text: `Hello ${review.customerName},

Thank you for taking the time to share your experience with Silver Spoon Restaurant.

We have received your review and it is currently waiting for our team's approval. Once approved, it may appear on our website.

We appreciate your support and look forward to serving you again!

Silver Spoon Restaurant`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:10px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(review.customerName)},</h3>
        <p>Thank you for taking the time to share your experience with us!</p>
        <p>We have successfully received your review.</p>
        <p><b>Rating:</b> ${review.rating}/5</p>
        <p><b>Your feedback:</b> ${escapeHtml(review.comment)}</p>
        <p>Your review is currently waiting for our team's approval. Once approved, it may appear on our website.</p>
        <p>We truly appreciate your support and look forward to serving you again!</p>
        <p>Warm regards,<br/>Silver Spoon Restaurant</p>
      </div>
    `,
  });
};

export default createTransporter;