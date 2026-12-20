const User = require("../models/User");

// Check whether the user has an active login session.
async function requireLogin(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to continue."
      });
    }

    const user = await User.findById(req.session.userId);

    if (!user || !user.isActive) {
      return req.session.destroy(() => {
        res.status(401).json({
          success: false,
          message: "Your session is invalid or your account is disabled."
        });
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not verify your account."
    });
  }
}

// Allow only Admin accounts.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "Admin") {
    return res.status(403).json({
      success: false,
      message: "Administrator access is required."
    });
  }

  next();
}

// Allow Admin and Staff accounts.
function requireStaff(req, res, next) {
  if (
    !req.user ||
    !["Admin", "Staff"].includes(req.user.role)
  ) {
    return res.status(403).json({
      success: false,
      message: "Staff access is required."
    });
  }

  next();
}

module.exports = {
  requireLogin,
  requireAdmin,
  requireStaff
};