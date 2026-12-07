import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";

dotenv.config();

const createAdmin = async () => {
  try {
    const {
      ADMIN_NAME,
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
    } = process.env;

    // Check required details
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin details missing in .env file");
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error(
        "Admin password must be at least 12 characters"
      );
    }

    // Connect MongoDB
    await connectDB();

    // Check existing admin
    const existingAdmin = await Admin.findOne({
      email: ADMIN_EMAIL.trim().toLowerCase(),
    });

    if (existingAdmin) {
      console.log("Admin account already exists.");
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      ADMIN_PASSWORD,
      12
    );

    // Create admin
    await Admin.create({
      name: ADMIN_NAME.trim(),
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully!");
  } catch (error) {
    console.error("Admin creation error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();