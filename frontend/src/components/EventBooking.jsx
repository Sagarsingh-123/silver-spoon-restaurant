import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Users,
  Mail,
  PartyPopper,
  Utensils,
  IndianRupee,
  CreditCard,
  Phone,
} from "lucide-react";

import {
  fetchEventByToken,
  submitFinalEventBooking,
  createEventAdvancePaymentOrder,
  verifyEventAdvancePayment,
} from "../services/eventService";

import "./EventBooking.css";

function EventBooking({ token }) {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    customerEmail: "",
    eventTime: "",
    finalGuests: "",
    decorationDetails: "",
    foodPreferences: "",
    budget: "",
    finalSpecialRequest: "",
  });

  const loadEvent = async () => {
    const data = await fetchEventByToken(token);
    setEvent(data);
    return data;
  };

  useEffect(() => {
    const loadBooking = async () => {
      try {
        const data = await fetchEventByToken(token);

        setEvent(data);

        setFormData((previous) => ({
          ...previous,
          finalGuests: String(data.finalGuests || data.guests || 1),
          customerEmail: data.customerEmail || "",
          eventTime: data.eventTime || "",
          decorationDetails: data.decorationDetails || "",
          foodPreferences: data.foodPreferences || "",
          budget:
            data.budget === undefined || data.budget === null
              ? ""
              : String(data.budget),
          finalSpecialRequest: data.finalSpecialRequest || "",
        }));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      loadBooking();
    } else {
      setError("Invalid booking link");
      setLoading(false);
    }
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      await submitFinalEventBooking(token, formData);
      await loadEvent();

      setSuccess(
        "Your event details have been submitted successfully! Our team will review your requirements and contact you for confirmation."
      );
    } catch (err) {
      setError(err.message || "Unable to submit event details");
    } finally {
      setSubmitting(false);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );

      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true), {
          once: true,
        });
        existingScript.addEventListener("error", () => resolve(false), {
          once: true,
        });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  const handleAdvancePayment = async () => {
    setError("");
    setSuccess("");
    setPaying(true);

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay. Please try again.");
      }

      const paymentData = await createEventAdvancePaymentOrder(token);

      if (!paymentData.order || !paymentData.key) {
        throw new Error("Invalid payment order received from server.");
      }

      const options = {
        key: paymentData.key,
        amount: paymentData.order.amount,
        currency: paymentData.order.currency,
        name: "Silver Spoon Restaurant",
        description: "Event Booking Advance Payment",
        order_id: paymentData.order.id,

        prefill: {
          name: event.customerName || "",
          email: event.customerEmail || "",
          contact: event.customerPhone || "",
        },

        handler: async function (response) {
          try {
            setError("");

            await verifyEventAdvancePayment(token, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            await loadEvent();

            setSuccess(
              "Advance payment successful! Your payment confirmation email will be sent shortly."
            );
          } catch (err) {
            setError(
              err.message ||
                "Payment verification failed. Please contact our team."
            );
          } finally {
            setPaying(false);
          }
        },

        modal: {
          ondismiss: function () {
            setPaying(false);
          },
        },

        theme: {
          color: "#173b2c",
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        setError(
          response.error?.description ||
            "Payment failed. Please try again."
        );
        setPaying(false);
      });

      razorpay.open();
    } catch (err) {
      setError(err.message || "Unable to start payment");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="event-booking-message">
        Loading booking details...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="event-booking-message">
        {error || "Unable to load booking details"}
      </div>
    );
  }

  if (event.bookingStatus === "Cancelled") {
    return (
      <div className="event-booking-message">
        <XCircleIcon />
        <h2>Booking Cancelled</h2>
        <p>
          Unfortunately, your event booking has been cancelled.
          Please contact our team for more information.
        </p>
      </div>
    );
  }

  if (event.paymentStatus === "Paid") {
    return (
      <div className="event-booking-message">
        <PartyPopper size={36} />
        <h2>Payment Successful!</h2>
        <p>Your advance payment has been received successfully.</p>

        <p>
          <strong>Event:</strong> {event.eventType}
        </p>
        <p>
          <strong>Date:</strong> {event.eventDate}
        </p>
        <p>
          <strong>Booking Status:</strong> {event.bookingStatus}
        </p>
        <p>
          <strong>Payment Status:</strong> Paid
        </p>
        <p>
          <strong>Advance Paid:</strong> ₹{event.advanceAmount}
        </p>
      </div>
    );
  }

  if (event.bookingStatus === "Confirmed") {
    return (
      <div className="event-booking-message">
        <PartyPopper size={36} />

        <h2>Event Booking Confirmed!</h2>

        <p>
          Your event booking has been confirmed by our team.
          Please pay the advance amount to complete your booking.
        </p>

        <div className="event-booking-summary">
          <h3>Booking Details</h3>

          <p>
            <strong>Name:</strong> {event.customerName}
          </p>
          <p>
            <strong>Phone:</strong> {event.customerPhone}
          </p>
          <p>
            <strong>Email:</strong> {event.customerEmail}
          </p>
          <p>
            <strong>Event:</strong> {event.eventType}
          </p>
          <p>
            <strong>Date:</strong> {event.eventDate}
          </p>
          <p>
            <strong>Event Time:</strong> {event.eventTime || "Not provided"}
          </p>
          <p>
            <strong>Guests:</strong> {event.finalGuests || event.guests}
          </p>
          <p>
            <strong>Total Amount:</strong> ₹{event.totalAmount}
          </p>
          <p>
            <strong>Advance Amount:</strong> ₹{event.advanceAmount}
          </p>
          <p>
            <strong>Payment Status:</strong> {event.paymentStatus || "Pending"}
          </p>
        </div>

        {error && <div className="event-booking-error">{error}</div>}
        {success && <div className="event-booking-success">{success}</div>}

        {Number(event.advanceAmount) > 0 && (
          <button
            type="button"
            onClick={handleAdvancePayment}
            disabled={paying}
          >
            <CreditCard size={18} />
            {paying
              ? "Processing..."
              : `Pay Advance ₹${event.advanceAmount}`}
          </button>
        )}
      </div>
    );
  }

  if (event.bookingStatus === "Details Submitted") {
    return (
      <div className="event-booking-message">
        <PartyPopper size={36} />

        <h2>Details Submitted Successfully!</h2>

        <p>
          Your event details have been received. Our team will
          review your requirements and confirm your booking soon.
        </p>

        <p>
          You will receive an email when your booking is confirmed.
          You can pay the advance amount after confirmation.
        </p>

        <div className="event-booking-summary">
          <p>
            <strong>Event:</strong> {event.eventType}
          </p>
          <p>
            <strong>Date:</strong> {event.eventDate}
          </p>
          <p>
            <strong>Guests:</strong> {event.finalGuests}
          </p>
          <p>
            <strong>Status:</strong> {event.bookingStatus}
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="event-booking-section">
      <div className="event-booking-container">
        <div className="event-booking-heading">
          <PartyPopper size={34} />
          <h2>Complete Your Event Booking</h2>
          <p>Please provide the final details for your event.</p>
        </div>

        <div className="event-booking-summary">
          <h3>Enquiry Details</h3>

          <p>
            <strong>Name:</strong> {event.customerName}
          </p>
          <p>
            <Phone size={15} />
            <strong>Phone:</strong> {event.customerPhone}
          </p>
          <p>
            <strong>Event:</strong> {event.eventType}
          </p>
          <p>
            <strong>Date:</strong> {event.eventDate}
          </p>
          <p>
            <strong>Guests initially requested:</strong> {event.guests}
          </p>
        </div>

        {error && <div className="event-booking-error">{error}</div>}
        {success && <div className="event-booking-success">{success}</div>}

        {!success && (
          <form onSubmit={handleSubmit} className="event-booking-form">
            <div className="event-booking-field">
              <label>
                <Mail size={16} /> Email Address *
              </label>
              <input
                type="email"
                name="customerEmail"
                value={formData.customerEmail}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="event-booking-field">
              <label>
                <Clock size={16} /> Event Time *
              </label>
              <input
                type="time"
                name="eventTime"
                value={formData.eventTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="event-booking-field">
              <label>
                <Users size={16} /> Final Number of Guests *
              </label>
              <input
                type="number"
                name="finalGuests"
                min="1"
                max="100"
                value={formData.finalGuests}
                onChange={handleChange}
                required
              />
            </div>

            <div className="event-booking-field">
              <label>
                <PartyPopper size={16} /> Decoration Details
              </label>
              <textarea
                name="decorationDetails"
                value={formData.decorationDetails}
                onChange={handleChange}
                placeholder="Tell us about your decoration requirements"
              />
            </div>

            <div className="event-booking-field">
              <label>
                <Utensils size={16} /> Food Preferences
              </label>
              <textarea
                name="foodPreferences"
                value={formData.foodPreferences}
                onChange={handleChange}
                placeholder="Veg, non-veg, special menu, etc."
              />
            </div>

            <div className="event-booking-field">
              <label>
                <IndianRupee size={16} /> Approximate Budget (₹)
              </label>
              <input
                type="number"
                name="budget"
                min="0"
                value={formData.budget}
                onChange={handleChange}
                placeholder="Enter your budget"
              />
            </div>

            <div className="event-booking-field">
              <label>
                <CalendarDays size={16} /> Additional Requirements
              </label>
              <textarea
                name="finalSpecialRequest"
                value={formData.finalSpecialRequest}
                onChange={handleChange}
                placeholder="Any other requirements?"
              />
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Final Details"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function XCircleIcon() {
  return <XCircle size={36} />;
}

export default EventBooking;