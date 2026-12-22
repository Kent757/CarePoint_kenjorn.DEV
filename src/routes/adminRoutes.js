const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const QueueEntry = require("../models/QueueEntry");
const Notification = require("../models/Notification");
const {
  requireLogin,
  requireAdmin
} = require("../middleware/authMiddleware");
const { formatUserProfile } = require("../utils/userProfile");

const router = express.Router();
const adminNotificationFilter = {
  recipientUserId: null,
  recipientRole: { $in: ["Admin", "Staff", "All"] }
};

// All routes in this file require an active Admin session.
router.use(requireLogin, requireAdmin);

// â”€â”€â”€ GET /api/admin/patients â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Retrieve total count of registered patients
router.get("/patients", async (req, res) => {
  try {
    const count = await User.countDocuments({
      role: "Patient"
    });

    return res.json({
      success: true,
      count
    });
  } catch (error) {
    console.error("Patient count error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve patient count."
    });
  }
});

// â”€â”€â”€ GET /api/admin/overview-stats â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Comprehensive overview stats for the main dashboard
router.get("/overview-stats", async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [
      totalPatients,
      waitingQueue,
      servingQueue,
      completedToday,
      appointmentStats,
      recentQueue,
      recentAppointments
    ] = await Promise.all([
      User.countDocuments({ role: "Patient" }),
      QueueEntry.countDocuments({ status: "Waiting" }),
      QueueEntry.countDocuments({ status: "Serving" }),
      QueueEntry.countDocuments({
        status: "Completed",
        updatedAt: { $gte: todayStart, $lte: todayEnd }
      }),
      Appointment.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),
      QueueEntry.find({ status: "Waiting" })
        .sort({ priority: 1, createdAt: 1 })
        .limit(5),
      Appointment.find()
        .populate("patient", "fullName email phone avatar")
        .sort({ appointmentDate: 1 })
        .limit(5)
    ]);

    // Format appointment status counts
    const apptMap = {
      Pending: 0,
      Approved: 0,
      Completed: 0,
      Cancelled: 0
    };

    appointmentStats.forEach((item) => {
      if (item._id && apptMap.hasOwnProperty(item._id)) {
        apptMap[item._id] = item.count;
      }
    });

    return res.json({
      success: true,
      data: {
        totalPatients,
        waitingQueue,
        servingQueue,
        completedToday,
        appointments: apptMap,
        recentQueue,
        recentAppointments,
        serverStatus: "Running",
        dbStatus: mongoose.connection.readyState === 1 ? "Connected" : "Connecting",
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Overview stats error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard overview statistics."
    });
  }
});

// â”€â”€â”€ GET /api/admin/staff â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Retrieve staff and administrators list
router.get("/staff", async (req, res) => {
  try {
    const { search = "", role = "All" } = req.query;

    const query = {
      role: { $in: ["Admin", "Staff"] }
    };

    if (role === "Admin" || role === "Staff") {
      query.role = role;
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { fullName: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } }
      ];
    }

    const [staffList, totalCount, activeCount, adminCount, staffCount] =
      await Promise.all([
        User.find(query)
          .select("-password")
          .sort({ role: 1, fullName: 1 }),
        User.countDocuments({ role: { $in: ["Admin", "Staff"] } }),
        User.countDocuments({ role: { $in: ["Admin", "Staff"] }, isActive: true }),
        User.countDocuments({ role: "Admin" }),
        User.countDocuments({ role: "Staff" })
      ]);

    return res.json({
      success: true,
      counts: {
        total: totalCount,
        active: activeCount,
        admins: adminCount,
        staff: staffCount
      },
      staff: staffList.map((s) => formatUserProfile(s))
    });
  } catch (error) {
    console.error("Staff list error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve staff members."
    });
  }
});

// â”€â”€â”€ POST /api/admin/staff â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Create a new staff or admin user
router.post("/staff", async (req, res) => {
  try {
    const { fullName, email, password, role = "Staff", phone = "" } = req.body;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required."
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required."
      });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long."
      });
    }

    if (!["Admin", "Staff"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be either 'Admin' or 'Staff'."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      phone: phone ? phone.trim() : "",
      isActive: true
    });

    try {
      await Notification.create({
        title: "👥 New Staff Account Created",
        message: `${newUser.fullName} was added as ${role} by Admin.`,
        type: "system",
        link: "#staff"
      });
    } catch (notifErr) {
      console.warn("Could not create staff notification:", notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: `${role} account created successfully.`,
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        isActive: newUser.isActive
      }
    });
  } catch (error) {
    console.error("Create staff error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create staff account."
    });
  }
});

// â”€â”€â”€ PATCH /api/admin/staff/:id/status â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Toggle staff member active/deactivated status
router.patch("/staff/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own administrator account."
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found."
      });
    }

    user.isActive = Boolean(isActive);
    await user.save();

    try {
      await Notification.create({
        title: user.isActive ? "🟢 Staff Account Activated" : "🔴 Staff Account Deactivated",
        message: `${user.fullName} (${user.role}) was ${user.isActive ? "activated" : "deactivated"}.`,
        type: "system",
        link: "#staff"
      });
    } catch (notifErr) {
      console.warn("Could not create staff status notification:", notifErr.message);
    }

    return res.json({
      success: true,
      message: `Account has been ${user.isActive ? "activated" : "deactivated"}.`,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error("Update staff status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update staff status."
    });
  }
});

// â”€â”€â”€ PATCH /api/admin/staff/:id â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Edit staff details (name, phone, role)
router.patch("/staff/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, phone, role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found."
      });
    }

    if (fullName && fullName.trim()) {
      user.fullName = fullName.trim();
    }

    if (typeof phone === "string") {
      user.phone = phone.trim();
    }

    if (role && ["Admin", "Staff"].includes(role)) {
      // Prevent demoting self
      if (id === req.user._id.toString() && role !== "Admin") {
        return res.status(400).json({
          success: false,
          message: "You cannot demote your own administrator account."
        });
      }
      user.role = role;
    }

    await user.save();

    return res.json({
      success: true,
      message: "Staff details updated successfully.",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error("Edit staff error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update staff member."
    });
  }
});

// ─── GET /api/admin/profile-lookup ────────────────────────────────────────────
// Inspect full profile details + appointments + queue history for any user or walk-in patient
router.get("/profile-lookup", async (req, res) => {
  try {
    const { userId = "", name = "" } = req.query;
    let user = null;

    if (userId && mongoose.isValidObjectId(userId)) {
      user = await User.findById(userId);
    }

    const cleanName = typeof name === "string" ? name.trim() : "";
    if (!user && cleanName) {
      const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      user = await User.findOne({
        fullName: { $regex: new RegExp(`^${escaped}$`, "i") }
      });
    }

    if (user) {
      const escapedUserName = user.fullName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const [appointments, queueHistory] = await Promise.all([
        Appointment.find({ patient: user._id })
          .sort({ appointmentDate: -1 })
          .limit(10),
        QueueEntry.find({
          patientName: { $regex: new RegExp(`^${escapedUserName}$`, "i") }
        })
          .sort({ createdAt: -1 })
          .limit(10)
      ]);

      return res.json({
        success: true,
        registered: true,
        user: formatUserProfile(user),
        appointments,
        queueHistory
      });
    }

    if (cleanName) {
      const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const queueHistory = await QueueEntry.find({
        patientName: { $regex: new RegExp(`^${escaped}$`, "i") }
      })
        .sort({ createdAt: -1 })
        .limit(10);

      return res.json({
        success: true,
        registered: false,
        walkInName: cleanName,
        appointments: [],
        queueHistory
      });
    }

    return res.status(404).json({
      success: false,
      message: "User profile could not be found."
    });
  } catch (error) {
    console.error("Profile lookup error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load user profile."
    });
  }
});

// â”€â”€â”€ NOTIFICATIONS API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// GET /api/admin/notifications
// Retrieve all admin notifications, with auto-seed if none exist
router.get("/notifications", async (req, res) => {
  try {
    let count = await Notification.countDocuments(adminNotificationFilter);

    // Auto-seed initial 3 notifications if collection is empty
    if (count === 0) {
      await Notification.insertMany([
        {
          title: "Emergency Patient in Queue",
          message: "Patient Maria Santos (Emergency Priority) has been added to the queue.",
          type: "emergency",
          link: "#queue",
          isRead: false,
          createdAt: new Date(Date.now() - 5 * 60 * 1000)
        },
        {
          title: "New Appointment Request",
          message: "Pedro Penduko submitted an appointment request for Tomorrow at 10:00 AM.",
          type: "appointment",
          link: "#appointments",
          isRead: false,
          createdAt: new Date(Date.now() - 35 * 60 * 1000)
        },
        {
          title: "New Patient Registered",
          message: "Elena Cruz has created a new patient account with CarePoint Clinic.",
          type: "patient",
          link: "#overview",
          isRead: false,
          createdAt: new Date(Date.now() - 90 * 60 * 1000)
        }
      ]);
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(adminNotificationFilter).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ ...adminNotificationFilter, isRead: false })
    ]);

    return res.json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications
    });
  } catch (error) {
    console.error("Fetch notifications error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications."
    });
  }
});

// PATCH /api/admin/notifications/:id/read
// Mark a notification as read (or toggle)
router.patch("/notifications/:id/read", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID."
      });
    }

    const notif = await Notification.findOne({ _id: id, ...adminNotificationFilter });
    if (!notif) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    notif.isRead = req.body.isRead !== undefined ? Boolean(req.body.isRead) : true;
    await notif.save();

    const unreadCount = await Notification.countDocuments({ ...adminNotificationFilter, isRead: false });

    return res.json({
      success: true,
      message: notif.isRead ? "Marked as read." : "Marked as unread.",
      notification: notif,
      unreadCount
    });
  } catch (error) {
    console.error("Update notification error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update notification."
    });
  }
});

// PATCH /api/admin/notifications/mark-all-read
// Mark all notifications as read
router.patch("/notifications/mark-all-read", async (req, res) => {
  try {
    await Notification.updateMany({ ...adminNotificationFilter, isRead: false }, { $set: { isRead: true } });
    return res.json({
      success: true,
      message: "All notifications marked as read.",
      unreadCount: 0
    });
  } catch (error) {
    console.error("Mark all read error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to mark all notifications as read."
    });
  }
});

// DELETE /api/admin/notifications/:id
// Delete a single notification
router.delete("/notifications/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID."
      });
    }

    const notif = await Notification.findOneAndDelete({ _id: id, ...adminNotificationFilter });
    if (!notif) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    const unreadCount = await Notification.countDocuments({ ...adminNotificationFilter, isRead: false });

    return res.json({
      success: true,
      message: "Notification deleted.",
      unreadCount
    });
  } catch (error) {
    console.error("Delete notification error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to delete notification."
    });
  }
});

// DELETE /api/admin/notifications
// Clear all notifications
router.delete("/notifications", async (req, res) => {
  try {
    await Notification.deleteMany(adminNotificationFilter);
    return res.json({
      success: true,
      message: "All notifications cleared.",
      unreadCount: 0
    });
  } catch (error) {
    console.error("Clear notifications error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to clear notifications."
    });
  }
});

module.exports = router;
