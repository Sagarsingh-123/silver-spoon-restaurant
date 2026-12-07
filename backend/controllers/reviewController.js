// backend/controllers/reviewController.js

import Review from "../models/Review.js";
import { sendReviewThankYouEmail } from "../config/mailer.js";

// Create a new customer review
export const createReview = async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      rating,
      comment,
    } = req.body;

    if (
      !customerName?.trim() ||
      !rating ||
      !comment?.trim()
    ) {
      return res.status(400).json({
        message: "Name, rating and comment are required",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5",
      });
    }

    const review = await Review.create({
      customerName: customerName.trim(),
      customerEmail: customerEmail?.trim().toLowerCase() || "",
      rating: numericRating,
      comment: comment.trim(),
      reviewStatus: "Pending",
    });

    // Send thank-you email after saving the review
    // Email failure should not undo the saved review
    if (review.customerEmail) {
      try {
        await sendReviewThankYouEmail(review);
        console.log("Review thank-you email sent successfully.");
      } catch (emailError) {
        console.error(
          "Review thank-you email failed:",
          emailError.message
        );
      }
    }

    return res.status(201).json({
      message: "Review submitted successfully. Waiting for approval.",
      review,
    });
  } catch (error) {
    console.error("Create review error:", error);

    return res.status(500).json({
      message: "Unable to submit review",
      error: error.message,
    });
  }
};

// Get ALL reviews for Admin Dashboard
export const getReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort({
      createdAt: -1,
    });

    return res.status(200).json(reviews);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to fetch reviews",
      error: error.message,
    });
  }
};

// Get only APPROVED reviews for Public Website
export const getPublicReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      reviewStatus: "Approved",
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json(reviews);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to fetch public reviews",
      error: error.message,
    });
  }
};

// Update review status from Admin Dashboard
export const updateReviewStatus = async (req, res) => {
  try {
    const { reviewStatus } = req.body;

    const allowedStatuses = [
      "Pending",
      "Approved",
      "Rejected",
    ];

    if (!allowedStatuses.includes(reviewStatus)) {
      return res.status(400).json({
        message: "Invalid review status",
      });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { reviewStatus },
      { new: true, runValidators: true }
    );

    if (!review) {
      return res.status(404).json({
        message: "Review not found",
      });
    }

    return res.status(200).json({
      message: "Review status updated successfully",
      review,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update review status",
      error: error.message,
    });
  }
};

// Delete review from Admin Dashboard
export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(
      req.params.id
    );

    if (!review) {
      return res.status(404).json({
        message: "Review not found",
      });
    }

    return res.status(200).json({
      message: "Review deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to delete review",
      error: error.message,
    });
  }
};