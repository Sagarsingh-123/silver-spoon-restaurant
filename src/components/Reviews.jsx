import { Star, Quote } from "lucide-react";
import "./Reviews.css";

const reviews = [
  {
    id: 1,
    name: "Aarav Sharma",
    role: "Food Lover",
    rating: 5,
    review:
      "Amazing food and a beautiful atmosphere. The service was warm and the overall experience was wonderful.",
  },
  {
    id: 2,
    name: "Priya Verma",
    role: "Regular Guest",
    rating: 5,
    review:
      "Loved the ambience and the taste of the food. A perfect place to spend quality time with family.",
  },
  {
    id: 3,
    name: "Rahul Kapoor",
    role: "Happy Customer",
    rating: 5,
    review:
      "Everything was excellent, from the presentation to the taste. I would definitely visit again.",
  },
];

function Reviews() {
  return (
    <section className="reviews-section section-padding" id="reviews">
      <div className="container">
        <div className="reviews-heading">
          <span className="reviews-tag">TESTIMONIALS</span>
          <h2 className="section-title">
            What Our Guests <span>Say</span>
          </h2>
          <p className="section-subtitle">
            Every experience matters. Here's what our guests have to say.
          </p>
        </div>

        <div className="reviews-grid">
          {reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <Quote className="review-quote-icon" size={35} />

              <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: review.rating }, (_, index) => (
                  <Star key={index} size={17} fill="currentColor" />
                ))}
              </div>

              <p className="review-text">{review.review}</p>

              <div className="review-author">
                <div className="review-avatar">
                  {review.name.charAt(0)}
                </div>

                <div>
                  <h3>{review.name}</h3>
                  <span>{review.role}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Reviews;