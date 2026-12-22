const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const QueueEntry = require("../models/QueueEntry");
const Notification = require("../models/Notification");
const {
  requireLogin,
  requireStaff
} = require("../middleware/authMiddleware");
const { formatUserProfile } = require("../utils/userProfile");

const router = express.Router();

// All routes here require at minimum an active Staff session.
router.use(requireLogin, requireStaff);

// ─── GET /api/staff/me ────────────────────────────────────────────────────────
// Return the current staff member's profile.
router.get("/me", async (req, res) => {
  try {
    return res.json({
      success: true,
      data: formatUserProfile(req.user)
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
        .select("fullName email phone avatar age gender address bloodType createdAt isActive")
        .sort({ fullName: 1 }),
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

router.get("/notifications", async (req, res) => {
  try {
    const filter = { recipientUserId: req.user._id, recipientRole: "Staff" };
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ ...filter, isRead: false })
    ]);
    return res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("Fetch staff notifications error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch notifications." });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID." });
    }
    const filter = { _id: id, recipientUserId: req.user._id, recipientRole: "Staff" };
    const notification = await Notification.findOneAndUpdate(filter, { $set: { isRead: true } }, { new: true });
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }
    const unreadCount = await Notification.countDocuments({ recipientUserId: req.user._id, recipientRole: "Staff", isRead: false });
    return res.json({ success: true, notification, unreadCount });
  } catch (error) {
    console.error("Update staff notification error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update notification." });
  }
});

router.patch("/notifications/read-all", async (req, res) => {
  try {
    await Notification.updateMany(
      { recipientUserId: req.user._id, recipientRole: "Staff", isRead: false },
      { $set: { isRead: true } }
    );
    return res.json({ success: true, unreadCount: 0 });
  } catch (error) {
    console.error("Mark staff notifications read error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update notifications." });
  }
});

module.exports = router;
