
const express = require("express");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { requireLogin } = require("../middleware/authMiddleware");
const { registrationRateLimiter } = require("../middleware/rateLimitMiddleware");
const {
  ALLOWED_GENDERS,
  ALLOWED_BLOOD_TYPES,
  computeAgeFromDob,
  validateAvatarValue,
  formatUserProfile
} = require("../utils/userProfile");

const router = express.Router();

const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  "780113516506-j3rcp9ig6amovmmbfoikjkvb2gko5v79.apps.googleusercontent.com";
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// GOOGLE CONFIG: Public client ID for Google Identity Services frontend
router.get("/google-config", (req, res) => {
  return res.json({
    success: true,
    clientId: GOOGLE_CLIENT_ID
  });
});

// GOOGLE AUTH: Verify token from Google Identity Services and log in / auto-register
router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Missing Google authentication credential."
      });
    }

    // Verify token with Google's API
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID
      });
      payload = ticket.getPayload();
    } catch (verifyError) {
      console.error("Google token verification failed:", verifyError.message);
      return res.status(401).json({
        success: false,
        message: "Google verification failed. Token is invalid or expired."
      });
    }

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(400).json({
        success: false,
        message: "Your Google email could not be verified."
      });
    }

    const normalizedEmail = payload.email.trim().toLowerCase();

    // Find existing account by googleId OR email
    let user = await User.findOne({
      $or: [{ googleId: payload.sub }, { email: normalizedEmail }]
    });

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your account is disabled. Please contact the administrator."
        });
      }

      // Link googleId and keep Google profile picture synced unless user uploaded custom photo/preset
      let needsSave = false;
      if (!user.googleId) {
        user.googleId = payload.sub;
        needsSave = true;
      }
      if (payload.picture && user.googlePicture !== payload.picture) {
        user.googlePicture = payload.picture;
        needsSave = true;
      }
      if (
        payload.picture &&
        (!user.avatar || user.avatar.startsWith("https://lh3.googleusercontent.com"))
      ) {
        if (user.avatar !== payload.picture) {
          user.avatar = payload.picture;
          needsSave = true;
        }
      }
      if (needsSave) {
        await user.save();
      }
    } else {
      // New user registering via Google -> default role: Patient
      user = await User.create({
        fullName: payload.name || "Google User",
        email: normalizedEmail,
        googleId: payload.sub,
        avatar: payload.picture || "",
        googlePicture: payload.picture || "",
        role: "Patient"
      });

      try {
        await Notification.create({
          title: "👤 New Patient Registered (Google)",
          message: `${user.fullName} registered using Google (${user.email}).`,
          type: "patient",
          link: "#overview"
        });
      } catch (notifErr) {
        console.warn("Could not create register notification:", notifErr.message);
      }
    }

    // Establish persistent session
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

        try {
          const roleLabel =
            user.role === "Admin"
              ? "Administrator"
              : user.role === "Staff"
              ? "Staff Member"
              : "Patient";
          const timeStr = new Date().toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit"
          });
          Notification.create({
            title: `🔐 ${roleLabel} Signed In (Google)`,
            message: `${user.fullName} (${user.role}) logged in with Google at ${timeStr}.`,
            type: "system",
            link: user.role === "Staff" ? "#staff" : "#overview"
          }).catch(() => {});
        } catch (notifErr) {
          console.warn("Could not log login notification:", notifErr.message);
        }

        return res.json({
          success: true,
          message: "Google sign-in successful.",
          data: formatUserProfile(user)
        });
      });
    });
  } catch (error) {
    console.error("Google auth route error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error during Google sign-in."
    });
  }
});

// REGISTER: Create a patient account only
router.post("/register", registrationRateLimiter, async (req, res) => {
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

    const normalizedEmail = email.trim().toLowerCase();
    if (
      fullName.trim().length > 100 ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      (phone !== undefined &&
        (typeof phone !== "string" || phone.trim().length > 30))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please check the name, email, and phone number and try again."
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password must be 128 characters or fewer."
      });
    }

    const passwordTypeCount = [
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /\d/.test(password),
      /[^A-Za-z0-9]/.test(password)
    ].filter(Boolean).length;

    if (password.length < 12 || passwordTypeCount < 3) {
      return res.status(400).json({
        success: false,
        message: "Use at least 12 characters and at least 3 types: uppercase, lowercase, number, or symbol."
      });
    }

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
          data: formatUserProfile(user)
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
      data: formatUserProfile(user)
    });
  } catch (error) {
    console.error("Session check error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not check login session."
    });
  }
});

// UPDATE PROFILE: Allow logged-in Patient, Staff, or Admin to update profile picture & personal details
router.put("/profile", requireLogin, async (req, res) => {
  try {
    const user = req.user;
    const {
      fullName,
      phone,
      dateOfBirth,
      age,
      gender,
      address,
      bloodType,
      emergencyContactName,
      emergencyContactPhone,
      specialization,
      bio,
      avatar
    } = req.body || {};

    if (fullName !== undefined) {
      if (typeof fullName !== "string" || fullName.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Full name must be at least 2 characters."
        });
      }
      user.fullName = fullName.trim().slice(0, 100);
    }

    if (phone !== undefined) {
      user.phone = typeof phone === "string" ? phone.trim().slice(0, 30) : "";
    }

    if (gender !== undefined) {
      const cleanGender = typeof gender === "string" ? gender.trim() : "";
      if (!ALLOWED_GENDERS.has(cleanGender)) {
        return res.status(400).json({
          success: false,
          message: "Invalid gender selection."
        });
      }
      user.gender = cleanGender;
    }

    if (address !== undefined) {
      user.address = typeof address === "string" ? address.trim().slice(0, 300) : "";
    }

    if (bloodType !== undefined) {
      const cleanBlood = typeof bloodType === "string" ? bloodType.trim() : "";
      if (!ALLOWED_BLOOD_TYPES.has(cleanBlood)) {
        return res.status(400).json({
          success: false,
          message: "Invalid blood type selection."
        });
      }
      user.bloodType = cleanBlood;
    }

    if (emergencyContactName !== undefined) {
      user.emergencyContactName =
        typeof emergencyContactName === "string"
          ? emergencyContactName.trim().slice(0, 100)
          : "";
    }

    if (emergencyContactPhone !== undefined) {
      user.emergencyContactPhone =
        typeof emergencyContactPhone === "string"
          ? emergencyContactPhone.trim().slice(0, 30)
          : "";
    }

    if (dateOfBirth !== undefined) {
      if (!dateOfBirth) {
        user.dateOfBirth = null;
      } else {
        const parsedDob = new Date(dateOfBirth);
        if (Number.isNaN(parsedDob.getTime()) || parsedDob > new Date()) {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid past date of birth."
          });
        }
        user.dateOfBirth = parsedDob;
        const derivedAge = computeAgeFromDob(parsedDob);
        if (derivedAge !== null) {
          user.age = derivedAge;
        }
      }
    }

    if (age !== undefined && (!dateOfBirth || dateOfBirth === "")) {
      if (age === null || age === "") {
        user.age = null;
      } else {
        const numericAge = Number(age);
        if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 130) {
          return res.status(400).json({
            success: false,
            message: "Age must be a whole number between 0 and 130."
          });
        }
        user.age = numericAge;
      }
    }

    if (["Admin", "Staff"].includes(user.role)) {
      if (specialization !== undefined) {
        user.specialization =
          typeof specialization === "string" ? specialization.trim().slice(0, 120) : "";
      }
      if (bio !== undefined) {
        user.bio = typeof bio === "string" ? bio.trim().slice(0, 400) : "";
      }
    }

    if (avatar !== undefined) {
      const check = validateAvatarValue(avatar);
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          message: check.message
        });
      }
      user.avatar = check.value;
    }

    await user.save();

    return res.json({
      success: true,
      message: "Profile updated successfully.",
      data: formatUserProfile(user)
    });
  } catch (error) {
    console.error("Profile update error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile."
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
