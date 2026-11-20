
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Notification = require("../models/Notification");

const router = express.Router();

// REGISTER: Create a patient account only
router.post("/register", async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: typeof phone === "string" ? phone.trim() : "",
      role: "Patient"
    });

    try {
      await Notification.create({
        title: "👤 New Patient Registered",
        message: `${user.fullName} created a new patient account (${user.email}).`,
        type: "patient",
        link: "#overview"
      });
    } catch (notifErr) {
      console.warn("Could not create register notification:", notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Patient account created successfully.",
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered."
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to register account."
    });
  }
});

// LOGIN: Verify credentials and create a session
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        console.error("Session regeneration error:", error.message);

        return res.status(500).json({
          success: false,
          message: "Could not create login session."
        });
      }

      req.session.userId = user._id.toString();

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Session save error:", saveError.message);

          return res.status(500).json({
            success: false,
            message: "Could not save login session."
          });
        }

        // Notify admin about login activity
        try {
          const roleLabel = user.role === "Admin" ? "Administrator" : (user.role === "Staff" ? "Staff Member" : "Patient");
          const timeStr = new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
          Notification.create({
            title: `🔐 ${roleLabel} Signed In`,
            message: `${user.fullName} (${user.role}) logged in at ${timeStr}.`,
            type: "system",
            link: user.role === "Staff" ? "#staff" : "#overview"
          }).catch(() => {});
        } catch (notifErr) {
          console.warn("Could not log login notification:", notifErr.message);
        }

        return res.json({
          success: true,
          message: "Login successful.",
          data: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
          }
        });
      });
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

// CHECK SESSION: Get the current user's profile
router.get("/me", async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        message: "You are not logged in."
      });
    }

    const user = await User.findById(req.session.userId);

    if (!user || !user.isActive) {
      return req.session.destroy(() => {
        res.clearCookie("clinic.sid", {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production"
        });

        res.status(401).json({
          success: false,
          message: "Account not found or disabled."
        });
      });
    }

    return res.json({
      success: true,
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Session check error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not check login session."
    });
  }
});

// LOGOUT: Destroy the current session
router.post("/logout", (req, res) => {
  if (!req.session) {
    res.clearCookie("clinic.sid");

    return res.json({
      success: true,
      message: "Logout successful."
    });
  }

  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Logout failed."
      });
    }

    res.clearCookie("clinic.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    return res.json({
      success: true,
      message: "Logout successful."
    });
  });
});

module.exports = router;
