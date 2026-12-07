
import mongoose from "mongoose";

const restaurantTableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
    },

    section: {
      type: String,
      default: "Main Hall",
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const RestaurantTable = mongoose.model(
  "RestaurantTable",
  restaurantTableSchema
);

export default RestaurantTable;
