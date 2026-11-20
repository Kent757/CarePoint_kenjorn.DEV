const express = require("express");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const QueueEntry = require("../models/QueueEntry");
const {
  requireLogin,
  requireStaff
} = require("../middleware/authMiddleware");

const router = express.Router();

// All routes here require at minimum an active Staff session.
router.use(requireLogin, requireStaff);

// ─── GET /api/staff/me ────────────────────────────────────────────────────────
// Return the current staff member's profile.
router.get("/me", async (req, res) => {
  try {
    return res.json({
      success: true,
      data: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        phone: req.user.phone
      }
    });
  } catch (error) {
    console.error("Staff profile error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profile."
    });
  }
});

// ─── GET /api/staff/dashboard ─────────────────────────────────────────────────
// Summary statistics for the staff dashboard overview.
router.get("/dashboard", async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [
      waitingCount,
      servingCount,
      completedToday,
      todayAppointments,
      pendingAppointments,
      approvedAppointments,
      completedAppointments,
      cancelledAppointments,
      recentQueue
    ] = await Promise.all([
      QueueEntry.countDocuments({ status: "Waiting" }),
      QueueEntry.countDocuments({ status: "Serving" }),
      QueueEntry.countDocuments({
        status: "Completed",
        updatedAt: { $gte: todayStart, $lte: todayEnd }
      }),
      Appointment.countDocuments({
        appointmentDate: { $gte: todayStart, $lte: todayEnd }
      }),
      Appointment.countDocuments({ status: "Pending" }),
      Appointment.countDocuments({ status: "Approved" }),
      Appointment.countDocuments({ status: "Completed" }),
      Appointment.countDocuments({ status: "Cancelled" }),
      QueueEntry.find({ status: "Waiting" })
        .sort({ priority: 1, createdAt: 1 })
        .limit(5)
    ]);

    return res.json({
      success: true,
      data: {
        waitingCount,
        servingCount,
        completedToday,
        todayAppointments,
        appointments: {
          pending: pendingAppointments,
          approved: approvedAppointments,
          completed: completedAppointments,
          cancelled: cancelledAppointments,
          total: pendingAppointments + approvedAppointments + completedAppointments + cancelledAppointments
        },
        recentQueue,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Staff dashboard stats error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics."
    });
  }
});

// ─── GET /api/staff/patients ──────────────────────────────────────────────────
// Search for registered patients (name, email, phone, or ID).
router.get("/patients", async (req, res) => {
  try {
    const { search = "" } = req.query;
    const query = { role: "Patient", isActive: true };

    if (search.trim()) {
      const trimmed = search.trim();
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      query.$or = [
        { fullName: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } }
      ];

      // If search looks like a valid Mongo ObjectId, also match by _id
      if (/^[0-9a-fA-F]{24}$/.test(trimmed)) {
        query.$or.push({ _id: trimmed });
      }
    }

    const [patients, totalPatients] = await Promise.all([
      User.find(query)
        .select("fullName email phone createdAt isActive")
        .sort({ fullName: 1 })
        .limit(100),
      User.countDocuments({ role: "Patient", isActive: true })
    ]);

    return res.json({
      success: true,
      totalCount: totalPatients,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    console.error("Patient search error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to search patients."
    });
  }
});

module.exports = router;
