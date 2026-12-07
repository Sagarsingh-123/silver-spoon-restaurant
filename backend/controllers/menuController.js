import Menu from "../models/Menu.js";

// Get all menu items
export const getMenuItems = async (req, res) => {
  try {
    const items = await Menu.find().sort({ createdAt: -1 });
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch menu", error: error.message });
  }
};

// Add new menu item
export const addMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, image, isAvailable } = req.body;

    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const newItem = await Menu.create({
      name,
      description,
      price,
      category,
      image,
      isAvailable,
    });

    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ message: "Failed to add menu item", error: error.message });
  }
};

// Update menu item
export const updateMenuItem = async (req, res) => {
  try {
    const updatedItem = await Menu.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );

    if (!updatedItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    res.status(200).json(updatedItem);
  } catch (error) {
    res.status(500).json({ message: "Failed to update menu item", error: error.message });
  }
};

// Delete menu item
export const deleteMenuItem = async (req, res) => {
  try {
    const deletedItem = await Menu.findByIdAndDelete(req.params.id);

    if (!deletedItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    res.status(200).json({ message: "Menu item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete menu item", error: error.message });
  }
};