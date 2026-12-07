import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    password: {
      type: String,
      required: function () {
        return this.isPasswordSet;
      },
      select: false,
    },

    isPasswordSet: {
      type: Boolean,
      default: true,
    },

    passwordSetupToken: {
      type: String,
      select: false,
    },

    passwordSetupExpires: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;