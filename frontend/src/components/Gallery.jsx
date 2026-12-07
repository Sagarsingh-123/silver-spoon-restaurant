import "./Gallery.css";

const galleryImages = [
  {
    id: 1,
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85",
    alt: "Elegant restaurant interior",
    title: "Elegant Interiors",
  },
  {
    id: 2,
    image:
      "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=800&q=85",
    alt: "Freshly prepared food",
    title: "Fresh & Delicious",
  },
  {
    id: 3,
    image:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=85",
    alt: "Fine dining table",
    title: "Fine Dining",
  },
  {
    id: 4,
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=85",
    alt: "Restaurant dining experience",
    title: "Beautiful Moments",
  },
  {
    id: 5,
    image:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=85",
    alt: "Delicious food served",
    title: "Signature Flavors",
  },
  {
    id: 6,
    image:
      "https://images.unsplash.com/photo-1515003197210-e0cd7184f8b5?auto=format&fit=crop&w=800&q=85",
    alt: "Restaurant cuisine",
    title: "Made with Love",
  },
];

function Gallery() {
  return (
    <section className="gallery-section section-padding" id="gallery">
      <div className="container">
        <div className="gallery-heading">
          <span className="gallery-tag">OUR GALLERY</span>
          <h2 className="section-title">
            A Glimpse of <span>Silver Spoon</span>
          </h2>
          <p className="section-subtitle">
            Discover our ambience, culinary creations and memorable experiences.
          </p>
        </div>

        <div className="gallery-grid">
          {galleryImages.map((item) => (
            <div className="gallery-item" key={item.id}>
              <img
                src={item.image}
                alt={item.alt}
                loading="lazy"
              />

              <div className="gallery-item-overlay">
                <h3>{item.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Gallery;