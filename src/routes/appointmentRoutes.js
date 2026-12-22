const express = require("express");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { requireLogin } = require("../middleware/authMiddleware");

const router = express.Router();

// All patient appointment endpoints require a valid login.
router.use(requireLogin);

// ─── GET /api/appointments ────────────────────────────────────────────────────
// Return only appointments belonging to the logged-in patient.
router.get("/", async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patient: req.user._id
    }).sort({ appointmentDate: -1 });

    return res.json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    console.error("Fetch patient appointments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your appointments."
    });
  }
});

// ─── GET /api/appointments/summary ────────────────────────────────────────────
// Returns aggregated stats and next upcoming appointment for patient overview.
router.get("/summary", async (req, res) => {
  try {
    const now = new Date();

    const [allAppointments, upcoming] = await Promise.all([
      Appointment.find({ patient: req.user._id }),
      Appointment.findOne({
        patient: req.user._id,
        appointmentDate: { $gte: now },
        status: { $in: ["Pending", "Approved"] }
      }).sort({ appointmentDate: 1 })
    ]);

    const total = allAppointments.length;
    const pending = allAppointments.filter((a) => a.status === "Pending").length;
    const approved = allAppointments.filter((a) => a.status === "Approved").length;
    const completed = allAppointments.filter((a) => a.status === "Completed").length;
    const cancelled = allAppointments.filter((a) => a.status === "Cancelled").length;

    return res.json({
      success: true,
      data: {
        total,
        pending,
        approved,
        completed,
        cancelled,
        upcomingAppointment: upcoming || null
      }
    });
  } catch (error) {
    console.error("Fetch patient appointment summary error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to load appointment summary."
    });
  }
});

// Patient notifications are scoped to the authenticated account.
router.get("/notifications", async (req, res) => {
  try {
    if (req.user.role !== "Patient") {
      return res.status(403).json({ success: false, message: "Patient access is required." });
    }

    const filter = { recipientUserId: req.user._id };
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ ...filter, isRead: false })
    ]);

    return res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("Fetch patient notifications error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch notifications." });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  try {
    if (req.user.role !== "Patient") {
      return res.status(403).json({ success: false, message: "Patient access is required." });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID." });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientUserId: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    const unreadCount = await Notification.countDocuments({ recipientUserId: req.user._id, isRead: false });
    return res.json({ success: true, notification, unreadCount });
  } catch (error) {
    console.error("Update patient notification error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update notification." });
  }
});

router.patch("/notifications/read-all", async (req, res) => {
  try {
    if (req.user.role !== "Patient") {
      return res.status(403).json({ success: false, message: "Patient access is required." });
    }
    await Notification.updateMany(
      { recipientUserId: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.json({ success: true, unreadCount: 0 });
  } catch (error) {
    console.error("Mark patient notifications read error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update notifications." });
  }
});

// ─── POST /api/appointments ───────────────────────────────────────────────────
// Create an appointment for the logged-in patient.
router.post("/", async (req, res) => {
  try {
    const { appointmentDate, reason } = req.body;

    if (
      typeof appointmentDate !== "string" ||
      !appointmentDate.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide an appointment date and time."
      });
    }

    if (typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for your appointment."
      });
    }

    if (reason.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "The appointment reason cannot exceed 500 characters."
      });
    }

    const parsedDate = new Date(appointmentDate);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid appointment date and time."
      });
    }

    if (parsedDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "The appointment date and time must be in the future."
      });
    }

    const appointment = await Appointment.create({
      patient: req.user._id,
      appointmentDate: parsedDate,
      reason: reason.trim(),
      status: "Pending"
    });

    // Notify Clinic Administration
    try {
      await Notification.create({
        title: "New Appointment Request",
        message: `${req.user.fullName || "A patient"} requested an appointment for ${parsedDate.toLocaleDateString()}.`,
        type: "appointment",
        link: "#appointments"
      });
    } catch (notifErr) {
      console.warn("Could not create appointment notification:", notifErr.message);
    }

    try {
      const staffUsers = await User.find({ role: "Staff", isActive: true }).select("_id");
      if (staffUsers.length) {
        await Notification.insertMany(staffUsers.map((staffUser) => ({
          title: "New Patient Appointment Request",
          message: `${req.user.fullName || "A patient"} requested an appointment for ${parsedDate.toLocaleDateString()}.`,
          type: "appointment",
          link: "#appointments",
          recipientRole: "Staff",
          recipientUserId: staffUser._id
        })));
      }
    } catch (notifErr) {
      console.warn("Could not create staff appointment notifications:", notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully.",
      appointment
    });
  } catch (error) {
    console.error("Create appointment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to submit your appointment request."
    });
  }
});

// ─── PATCH /api/appointments/:id/cancel ───────────────────────────────────────
// Allow patient to cancel their own pending or approved appointment.
router.patch("/:id/cancel", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID."
      });
    }

    const appointment = await Appointment.findOne({
      _id: id,
      patient: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found or you are not authorized to cancel it."
      });
    }

    if (["Completed", "Cancelled"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `This appointment is already ${appointment.status.toLowerCase()} and cannot be cancelled.`
      });
    }

    appointment.status = "Cancelled";
    await appointment.save();

    return res.json({
      success: true,
      message: "Your appointment has been cancelled.",
      appointment
    });
  } catch (error) {
    console.error("Cancel appointment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel your appointment."
    });
  }
});

module.exports = router;
