
import { useEffect, useState } from "react";
import { Star, Quote, Send } from "lucide-react";
import {
  fetchPublicReviews,
  createReview,
} from "../services/reviewService.js";
import "./Reviews.css";

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    rating: 0,
    comment: "",
  });

  const ratingLabels = {
    1: "Poor",
    2: "Fair",
    3: "Good",
    4: "Very Good",
    5: "Excellent",
  };

  // Load approved reviews
  const loadReviews = async () => {
    try {
      const data = await fetchPublicReviews();
      setReviews(data);
    } catch (err) {
      setError("Unable to load reviews right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle star rating
  const handleRating = (star) => {
    setFormData((prev) => ({
      ...prev,
      rating: star,
    }));

    setError("");
  };

  // Submit review
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!formData.customerName.trim() || !formData.comment.trim()) {
      setError("Please fill in your name and review.");
      return;
    }

    if (formData.rating === 0) {
      setError("Please select your rating before submitting.");
      return;
    }

    try {
      setSubmitting(true);

      const result = await createReview({
        ...formData,
        customerName: formData.customerName.trim(),
        customerEmail: formData.customerEmail.trim(),
        comment: formData.comment.trim(),
        rating: Number(formData.rating),
      });

      setMessage(
        result.message ||
        "Your review has been submitted for approval!"
      );

      setFormData({
        customerName: "",
        customerEmail: "",
        rating: 0,
        comment: "",
      });

      loadReviews();
    } catch (err) {
      setError(err.message || "Unable to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="reviews-section section-padding"
      id="reviews"
    >
      <div className="container">

        <div className="reviews-heading">
          <span className="reviews-tag">TESTIMONIALS</span>

          <h2 className="section-title">
            What Our Guests <span>Say</span>
          </h2>

          <p className="section-subtitle">
            Every experience matters. Share your experience
            with Silver Spoon.
          </p>
        </div>

        {/* Customer Reviews */}
        <div className="reviews-grid">

          {loading ? (
            <p>Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p>
              No approved reviews yet. Be the first to
              share your experience!
            </p>
          ) : (
            reviews.map((review) => (
              <article
                className="review-card"
                key={review._id}
              >
                <Quote
                  className="review-quote-icon"
                  size={35}
                />

                <div
                  className="review-stars"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from(
                    { length: Number(review.rating) },
                    (_, index) => (
                      <Star
                        key={index}
                        size={17}
                        fill="currentColor"
                      />
                    )
                  )}
                </div>

                <p className="review-text">
                  {review.comment}
                </p>

                <div className="review-author">
                  <div className="review-avatar">
                    {review.customerName?.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3>{review.customerName}</h3>
                    <span>Verified Guest</span>
                  </div>
                </div>
              </article>
            ))
          )}

        </div>

        {/* Customer Review Form */}
        <div className="review-form-container">

          <div className="review-form-heading">
            <span className="reviews-tag">
              SHARE YOUR EXPERIENCE
            </span>

            <h2>
              Write a <span>Review</span>
            </h2>

            <p>
              We would love to hear about your experience
              at Silver Spoon.
            </p>
          </div>

          <form
            className="review-form"
            onSubmit={handleSubmit}
          >

            <div className="review-input-group">
              <label htmlFor="customerName">
                Your Name *
              </label>

              <input
                type="text"
                id="customerName"
                name="customerName"
                placeholder="Enter your full name"
                value={formData.customerName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="review-input-group">
              <label htmlFor="customerEmail">
                Email Address
              </label>

              <input
                type="email"
                id="customerEmail"
                name="customerEmail"
                placeholder="Enter your email"
                value={formData.customerEmail}
                onChange={handleChange}
              />
            </div>

            {/* Customer Star Rating */}
            <div className="review-input-group">
              <label>Your Rating *</label>

              <div
                className="review-rating-select"
                role="radiogroup"
                aria-label="Select your rating"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    className={
                      star <= formData.rating
                        ? "rating-star active"
                        : "rating-star"
                    }
                    onClick={() => handleRating(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    aria-pressed={formData.rating === star}
                  >
                    <Star
                      size={30}
                      fill={
                        star <= formData.rating
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                ))}
              </div>

              <p className="rating-label">
                {formData.rating === 0
                  ? "Select your rating"
                  : `${formData.rating}/5 - ${ratingLabels[formData.rating]}`}
              </p>
            </div>

            <div className="review-input-group">
              <label htmlFor="comment">
                Your Review *
              </label>

              <textarea
                id="comment"
                name="comment"
                rows="5"
                placeholder="Tell us about your experience..."
                value={formData.comment}
                onChange={handleChange}
                required
              />
            </div>

            {message && (
              <p className="review-success">
                {message}
              </p>
            )}

            {error && (
              <p className="review-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="review-submit-btn"
              disabled={submitting}
            >
              <Send size={17} />
              {submitting ? "Submitting..." : "Submit Review"}
            </button>

            <p className="review-note">
              Your review will appear publicly after admin approval.
            </p>

          </form>
        </div>

      </div>
    </section>
  );
}

export default Reviews;
