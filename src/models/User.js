
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      select: false
    },

    googleId: {
      type: String,
      sparse: true,
      unique: true
    },

    avatar: {
      type: String,
      default: ""
    },

    googlePicture: {
      type: String,
      default: ""
    },

    role: {
      type: String,
      enum: ["Admin", "Staff", "Patient"],
      default: "Patient",
      required: true
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },

    age: {
      type: Number,
      min: 0,
      max: 130,
      default: null
    },

    dateOfBirth: {
      type: Date,
      default: null
    },

    gender: {
      type: String,
      enum: ["", "Male", "Female", "Other", "Prefer not to say"],
      default: ""
    },

    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },

    bloodType: {
      type: String,
      enum: ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
      default: ""
    },

    emergencyContactName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },

    emergencyContactPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },

    specialization: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
