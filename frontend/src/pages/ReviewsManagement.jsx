import { useEffect, useState } from "react";
import {
  Star,
  RefreshCw,
  Trash2,
  User,
  Mail,
  MessageSquare,
} from "lucide-react";

import {
  fetchReviews,
  updateReviewStatus,
  deleteReview,
} from "../services/reviewService.js";

import AdminNavigation from "../components/AdminNavigation.jsx";
import "./ReviewsManagement.css";

function ReviewsManagement() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchReviews();
      setReviews(data);
    } catch (err) {
      setError(err.message || "Unable to load reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      const result = await updateReviewStatus(id, status);

      setReviews((previous) =>
        previous.map((review) =>
          review._id === id
            ? result.review
            : review
        )
      );
    } catch (err) {
      alert(err.message || "Unable to update review");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmed) return;

    try {
      await deleteReview(id);

      setReviews((previous) =>
        previous.filter((review) => review._id !== id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete review");
    }
  };

  const counts = {
    Total: reviews.length,
    Pending: reviews.filter(
      (review) => review.reviewStatus === "Pending"
    ).length,
    Approved: reviews.filter(
      (review) => review.reviewStatus === "Approved"
    ).length,
    Rejected: reviews.filter(
      (review) => review.reviewStatus === "Rejected"
    ).length,
  };

  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      review.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      review.comment?.toLowerCase().includes(search.toLowerCase()) ||
      review.customerEmail?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || review.reviewStatus === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="reviews-management">
      <AdminNavigation />

      <div className="reviews-header">
        <div>
          <span className="reviews-tag">SILVER SPOON ADMIN</span>
          <h1>Reviews Management</h1>
          <p>Manage customer feedback and ratings</p>
        </div>

        <button
          className="reviews-refresh-btn"
          onClick={loadReviews}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="reviews-stats">
        {Object.entries(counts).map(([label, value]) => (
          <div className="review-stat-card" key={label}>
            <span>{label} Reviews</span>
            <h2>{value}</h2>
          </div>
        ))}
      </div>

      <div className="reviews-toolbar">
        <input
          type="text"
          placeholder="Search customer or review..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Reviews</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <p className="reviews-message">Loading reviews...</p>
      ) : error ? (
        <div className="reviews-error">
          <p>{error}</p>
          <button onClick={loadReviews}>Try Again</button>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="reviews-empty">
          <MessageSquare size={42} />
          <h3>No Reviews Found</h3>
          <p>Customer reviews will appear here.</p>
        </div>
      ) : (
        <div className="reviews-list">
          {filteredReviews.map((review) => (
            <div className="review-card" key={review._id}>
              <div className="review-card-top">
                <div className="review-customer">
                  <User size={20} />
                  <div>
                    <h3>{review.customerName}</h3>
                    {review.customerEmail && (
                      <span>
                        <Mail size={13} />
                        {review.customerEmail}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`review-status status-${review.reviewStatus?.toLowerCase()}`}
                >
                  {review.reviewStatus}
                </span>
              </div>

              <div className="review-stars">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    size={17}
                    fill={index < review.rating ? "#c9a56a" : "none"}
                    color="#c9a56a"
                  />
                ))}
                <span>{review.rating}/5</span>
              </div>

              <p className="review-comment">{review.comment}</p>

              <div className="review-actions">
                <select
                  value={review.reviewStatus}
                  onChange={(e) =>
                    handleStatusChange(review._id, e.target.value)
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <button
                  className="review-delete-btn"
                  onClick={() => handleDelete(review._id)}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ReviewsManagement;