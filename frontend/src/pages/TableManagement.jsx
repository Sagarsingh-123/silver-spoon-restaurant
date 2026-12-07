
import { useEffect, useState } from "react";
import {
  fetchTables,
  createTable,
  updateTable,
  deleteTable,
} from "../services/tableService.js";
import AdminNavigation from "../components/AdminNavigation.jsx";
import { Armchair, Plus, Pencil, Trash2, X } from "lucide-react";
import "./TableManagement.css";

const initialForm = {
  tableNumber: "",
  capacity: "",
  section: "Main Hall",
  description: "",
};

function TableManagement() {
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTables = async () => {
    try {
      setError("");
      const data = await fetchTables();
      setTables(data);
    } catch (err) {
      setError(err.message || "Unable to load tables");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const tableData = {
        ...form,
        capacity: Number(form.capacity),
      };

      if (editingId) {
        await updateTable(editingId, tableData);
        setSuccess("Table updated successfully.");
      } else {
        await createTable(tableData);
        setSuccess("New table added successfully.");
      }

      resetForm();
      await loadTables();
    } catch (err) {
      setError(err.message || "Unable to save table");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (table) => {
    setEditingId(table._id);
    setForm({
      tableNumber: table.tableNumber,
      capacity: String(table.capacity),
      section: table.section || "Main Hall",
      description: table.description || "",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleToggleActive = async (table) => {
    try {
      setError("");
      setSuccess("");

      await updateTable(table._id, {
        isActive: !table.isActive,
      });

      setSuccess(
        table.isActive
          ? "Table deactivated successfully."
          : "Table activated successfully."
      );

      await loadTables();
    } catch (err) {
      setError(err.message || "Unable to update table status");
    }
  };

  const handleDelete = async (table) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Table ${table.tableNumber}?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(table._id);
      setError("");
      setSuccess("");

      await deleteTable(table._id);

      setTables((previous) =>
        previous.filter((item) => item._id !== table._id)
      );

      setSuccess("Table deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete table");
    } finally {
      setDeletingId("");
    }
  };

  const activeCount = tables.filter((table) => table.isActive).length;

  return (
    <div className="table-management-page">
      <aside className="table-management-sidebar">
        <h2>
          Silver <span>Spoon</span>
        </h2>

        <p>MANAGEMENT</p>

        <nav>
          <a href="#admin">Dashboard</a>
          <a href="#admin/menu">Menu Management</a>
          <a href="#admin/orders">Orders</a>
          <a href="#admin/reservations">Reservations</a>
          <a href="#admin/tables" className="active">
            Table Management
          </a>
        </nav>

        <a href="#home" className="table-sidebar-back">
          ← Back to Website
        </a>
      </aside>

      <main className="table-management-main">
        <AdminNavigation />

        <header className="table-management-header">
          <div>
            <p>Restaurant Management</p>
            <h1>Table Management</h1>
            <span>Manage restaurant tables and seating capacity</span>
          </div>

          <button type="button" onClick={loadTables}>
            Refresh Tables
          </button>
        </header>

        <section className="table-summary-cards">
          <div>
            <span>Total Tables</span>
            <h2>{tables.length}</h2>
          </div>

          <div>
            <span>Active Tables</span>
            <h2>{activeCount}</h2>
          </div>

          <div>
            <span>Inactive Tables</span>
            <h2>{tables.length - activeCount}</h2>
          </div>
        </section>

        <section className="table-form-section">
          <h2>
            {editingId ? "Edit Table" : "Add New Table"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="table-form-grid">
              <label>
                Table Number
                <input
                  type="text"
                  name="tableNumber"
                  placeholder="Example: T1"
                  value={form.tableNumber}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Seating Capacity
                <input
                  type="number"
                  name="capacity"
                  placeholder="Example: 4"
                  min="1"
                  value={form.capacity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Section
                <select
                  name="section"
                  value={form.section}
                  onChange={handleChange}
                >
                  <option value="Main Hall">Main Hall</option>
                  <option value="Outdoor">Outdoor</option>
                  <option value="Family Area">Family Area</option>
                  <option value="Private Dining">Private Dining</option>
                </select>
              </label>

              <label>
                Description
                <input
                  type="text"
                  name="description"
                  placeholder="Optional details"
                  value={form.description}
                  onChange={handleChange}
                />
              </label>
            </div>

            <div className="table-form-actions">
              <button type="submit" disabled={saving}>
                {saving ? (
                  "Saving..."
                ) : editingId ? (
                  <>
                    <Pencil size={16} /> Update Table
                  </>
                ) : (
                  <>
                    <Plus size={17} /> Add Table
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="table-cancel-edit"
                  onClick={resetForm}
                >
                  <X size={16} /> Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {error && <p className="table-message error">{error}</p>}
        {success && <p className="table-message success">{success}</p>}

        <section className="table-list-section">
          <div className="table-list-heading">
            <h2>All Restaurant Tables</h2>
            <span>{tables.length} tables</span>
          </div>

          {loading ? (
            <p>Loading tables...</p>
          ) : tables.length === 0 ? (
            <div className="table-empty-state">
              <Armchair size={38} />
              <h3>No tables added yet</h3>
              <p>Add your first restaurant table using the form above.</p>
            </div>
          ) : (
            <div className="restaurant-tables-grid">
              {tables.map((table) => (
                <article
                  className="restaurant-table-card"
                  key={table._id}
                >
                  <div className="restaurant-table-card-top">
                    <div className="restaurant-table-icon">
                      <Armchair size={23} />
                    </div>

                    <span
                      className={
                        table.isActive
                          ? "table-status active"
                          : "table-status inactive"
                      }
                    >
                      {table.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <h3>Table {table.tableNumber}</h3>
                  <p>{table.section || "Main Hall"}</p>

                  <div className="table-capacity">
                    <strong>{table.capacity}</strong>
                    <span>Seats</span>
                  </div>

                  {table.description && (
                    <p className="table-description">
                      {table.description}
                    </p>
                  )}

                  <div className="restaurant-table-actions">
                    <button
                      type="button"
                      onClick={() => handleEdit(table)}
                    >
                      <Pencil size={15} /> Edit
                    </button>

                    <button
                      type="button"
                      className="table-toggle-btn"
                      onClick={() => handleToggleActive(table)}
                    >
                      {table.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      className="table-delete-btn"
                      disabled={deletingId === table._id}
                      onClick={() => handleDelete(table)}
                    >
                      <Trash2 size={15} />
                      {deletingId === table._id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default TableManagement;
