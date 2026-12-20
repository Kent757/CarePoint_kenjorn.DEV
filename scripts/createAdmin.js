const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

dotenv.config({
  path: path.join(__dirname, "../.env")
});

const User = require("../src/models/User");

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim();

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from .env");
  }

  if (!email || !password || !fullName) {
    throw new Error(
      "Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_FULL_NAME in .env first."
    );
  }

  if (password.length < 12) {
    throw new Error("Use an Admin password with at least 12 characters.");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error(
        "That email already exists. No account was changed. Choose a new email or review the existing account securely."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      fullName,
      email,
      password: hashedPassword,
      role: "Admin",
      isActive: true
    });

    console.log("Admin account created successfully.");
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error("Could not create Admin:", error.message);
  process.exitCode = 1;
});