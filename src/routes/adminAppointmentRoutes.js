const express = require("express");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");
const {
  requireLogin,
  requireStaff
} = require("../middleware/authMiddleware");

const router = express.Router();

// Admin and Staff access
router.use(requireLogin, requireStaff);

// GET /api/admin/appointments
// Retrieve all appointments for the admin dashboard.
router.get("/", async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate("patient", "fullName email phone avatar age gender address")
      .sort({ appointmentDate: 1 });

    return res.json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    console.error("Admin fetch appointments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointments."
    });
  }
});

// PATCH /api/admin/appointments/:id/status
// Update an appointment's status.
router.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID."
      });
    }

    const allowedStatuses = ["Approved", "Cancelled", "Completed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment status."
      });
    }

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    if (
      appointment.status === "Pending" &&
      !["Approved", "Cancelled"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Pending appointments can only be approved or cancelled."
      });
    }

    if (
      appointment.status === "Approved" &&
      !["Completed", "Cancelled"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid status change for an approved appointment."
      });
    }

    if (["Completed", "Cancelled"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: "This appointment is already finalized."
      });
    }

    appointment.status = status;
    await appointment.save();

    if (["Approved", "Cancelled"].includes(status)) {
      try {
        const appointmentDate = new Date(appointment.appointmentDate).toLocaleString();
        await Notification.create({
          title: status === "Approved" ? "Appointment Approved" : "Appointment Cancelled",
          message: status === "Approved"
            ? `Your appointment request for ${appointmentDate} has been approved.`
            : `Your appointment request for ${appointmentDate} was cancelled by the clinic.`,
          type: "appointment",
          link: "#appointments",
          recipientRole: "Patient",
          recipientUserId: appointment.patient
        });
      } catch (notifErr) {
        console.warn("Could not create patient appointment notification:", notifErr.message);
      }
    }

    try {
      const statusIcons = {
        Approved: "📅 Appointment Approved",
        Completed: "✅ Appointment Completed",
        Cancelled: "❌ Appointment Cancelled"
      };
      await Notification.create({
        title: statusIcons[status] || `Appointment ${status}`,
        message: `Appointment for ${new Date(appointment.appointmentDate).toLocaleDateString()} was marked as ${status}.`,
        type: "appointment",
        link: "#appointments"
      });
    } catch (notifErr) {
      console.warn("Could not create appointment status notification:", notifErr.message);
    }

    return res.json({
      success: true,
      message: `Appointment status updated to ${status}.`,
      appointment
    });
  } catch (error) {
    console.error("Admin update appointment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update appointment status."
    });
  }
});

module.exports = router;
