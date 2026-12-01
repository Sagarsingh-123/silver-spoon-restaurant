import { useEffect, useState } from "react";
import {
  fetchMenuItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from "../services/menuService.js";
import "./MenuManagement.css";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  image: "",
  isAvailable: true,
};

function MenuManagement() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadItems = async () => {
    try {
      setLoading(true);
      const data = await fetchMenuItems();
      setItems(data);
      setError("");
    } catch (err) {
      setError("Menu load nahi hua. Backend check karein.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const menuItem = {
        ...form,
        price: Number(form.price),
      };

      if (editingId) {
        await updateMenuItem(editingId, menuItem);
        setMessage("Dish successfully updated!");
      } else {
        await addMenuItem(menuItem);
        setMessage("New dish successfully added!");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);

    setForm({
      name: item.name || "",
      description: item.description || "",
      price: item.price ?? "",
      category: item.category || "",
      image: item.image || "",
      isAvailable: item.isAvailable !== false,
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this dish?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await deleteMenuItem(id);
      setMessage("Dish successfully deleted!");

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadItems();
    } catch (err) {
      setError(err.message || "Failed to delete dish.");
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const handleAvailability = async (item) => {
    try {
      setError("");
      setMessage("");

      await updateMenuItem(item._id, {
        ...item,
        isAvailable: !item.isAvailable,
      });

      setMessage("Availability updated!");
      await loadItems();
    } catch (err) {
      setError(err.message || "Availability update failed.");
    }
  };

  return (
    <div className="menu-management">
      <header className="mm-header">
        <div>
          <span className="mm-tag">RESTAURANT ADMIN</span>
          <h1>Menu Management</h1>
          <p>Add, edit, delete and manage restaurant dishes.</p>
        </div>

        <a href="#admin" className="mm-back">
          ← Dashboard
        </a>
      </header>

      <section className="mm-form-card">
        <h2>{editingId ? "Edit Dish" : "Add New Dish"}</h2>

        {message && <div className="mm-success">{message}</div>}
        {error && <div className="mm-error">{error}</div>}

        <form onSubmit={handleSubmit} className="mm-form">
          <div className="mm-field">
            <label>Dish Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter dish name"
              required
            />
          </div>

          <div className="mm-field">
            <label>Category</label>
            <input
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="e.g. Starter, Main Course"
              required
            />
          </div>

          <div className="mm-field">
            <label>Price (₹)</label>
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="Enter price"
              required
            />
          </div>

          <div className="mm-field">
            <label>Image URL</label>
            <input
              name="image"
              type="url"
              value={form.image}
              onChange={handleChange}
              placeholder="Paste food image URL"
            />
          </div>

          <div className="mm-field mm-full">
            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the dish"
              rows="3"
              required
            />
          </div>

          <label className="mm-availability mm-full">
            <input
              type="checkbox"
              name="isAvailable"
              checked={form.isAvailable}
              onChange={handleChange}
            />
            Dish is available
          </label>

          <div className="mm-form-actions mm-full">
            <button
              className="mm-submit"
              type="submit"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Dish"
                  : "Add Dish"}
            </button>

            {editingId && (
              <button
                type="button"
                className="mm-cancel"
                onClick={handleCancel}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="mm-list-section">
        <div className="mm-list-heading">
          <h2>All Menu Items</h2>
          <span>{items.length} items</span>
        </div>

        {loading ? (
          <p>Loading menu...</p>
        ) : items.length === 0 ? (
          <p>No menu items found.</p>
        ) : (
          <div className="mm-items">
            {items.map((item) => (
              <article className="mm-item-card" key={item._id}>
                <div className="mm-item-image">
                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <span>🍽️</span>
                  )}
                </div>

                <div className="mm-item-info">
                  <div className="mm-item-title">
                    <h3>{item.name}</h3>
                    <span className="mm-price">₹{item.price}</span>
                  </div>

                  <p className="mm-category">{item.category}</p>
                  <p className="mm-description">
                    {item.description}
                  </p>

                  <span
                    className={
                      item.isAvailable
                        ? "mm-badge available"
                        : "mm-badge unavailable"
                    }
                  >
                    {item.isAvailable ? "Available" : "Unavailable"}
                  </span>

                  <div className="mm-item-actions">
                    <button
                      type="button"
                      className="mm-edit"
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="mm-toggle"
                      onClick={() => handleAvailability(item)}
                    >
                      {item.isAvailable
                        ? "Mark Unavailable"
                        : "Mark Available"}
                    </button>

                    <button
                      type="button"
                      className="mm-delete"
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default MenuManagement;