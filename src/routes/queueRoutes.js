const express = require("express");
const QueueEntry = require("../models/QueueEntry");
const Notification = require("../models/Notification");
const PriorityQueue = require("../algorithms/PriorityQueue");

const router = express.Router();

const {
  requireLogin,
  requireStaff
} = require("../middleware/authMiddleware");

// â”€â”€â”€ GET /api/queue/my-status â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Allows any authenticated patient to retrieve their live queue status.
router.get("/my-status", requireLogin, async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // 1. Get currently serving patient
    const currentlyServing = await QueueEntry.findOne({
      status: "Serving"
    });

    // 2. Look for patient's queue entry for today (matched by patient full name)
    const patientName = req.user.fullName ? req.user.fullName.trim() : "";
    const escapedName = patientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const myEntry = await QueueEntry.findOne({
      patientName: { $regex: new RegExp(`^${escapedName}$`, "i") },
      createdAt: { $gte: todayStart, $lte: todayEnd }
    }).sort({ createdAt: -1 });

    const totalWaitingCount = await QueueEntry.countDocuments({ status: "Waiting" });

    if (!myEntry) {
      return res.json({
        success: true,
        hasActiveQueue: false,
        currentlyServingNumber: currentlyServing ? currentlyServing.queueNumber : null,
        currentlyServingName: currentlyServing ? currentlyServing.patientName : null,
        totalWaitingCount,
        lastUpdated: new Date().toISOString()
      });
    }

    // 3. If patient is currently Waiting, calculate position ahead using priority queue order
    let position = 1;
    let aheadCount = 0;

    if (myEntry.status === "Waiting") {
      const allWaiting = await QueueEntry.find({ status: "Waiting" });
      const priorityQueue = new PriorityQueue();
      for (const p of allWaiting) {
        priorityQueue.insert({
          id: p._id.toString(),
          priority: p.priority,
          createdAt: p.createdAt.getTime()
        });
      }

      const heap = priorityQueue.getAll();
      heap.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.createdAt - b.createdAt;
      });

      const myIdStr = myEntry._id.toString();
      const index = heap.findIndex((item) => item.id === myIdStr);
      if (index !== -1) {
        aheadCount = index;
        position = index + 1;
      }
    } else if (myEntry.status === "Serving") {
      position = 0;
      aheadCount = 0;
    }

    return res.json({
      success: true,
      hasActiveQueue: true,
      entry: {
        id: myEntry._id,
        patientName: myEntry.patientName,
        queueNumber: myEntry.queueNumber,
        priority: myEntry.priority,
        status: myEntry.status,
        createdAt: myEntry.createdAt
      },
      position,
      aheadCount,
      currentlyServingNumber: currentlyServing ? currentlyServing.queueNumber : null,
      currentlyServingName: currentlyServing ? currentlyServing.patientName : null,
      totalWaitingCount,
      estimatedWaitMinutes: aheadCount > 0 ? aheadCount * 12 : null,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error("Fetch patient queue status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your queue status."
    });
  }
});

// All routes below require an active Staff session.
router.use(requireLogin, requireStaff);

// GET: Display all patients in the queue
router.get("/", async (req, res) => {
  try {
    const patients = await QueueEntry.find({
      status: "Waiting"
    }).sort({ priority: 1, createdAt: 1 });

    res.json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve queue",
      error: error.message
    });
  }
});

// GET: Retrieve patients across all queue statuses
router.get("/all-statuses", async (req, res) => {
  try {
    const patients = await QueueEntry.find()
      .sort({ createdAt: 1 });

    return res.json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    console.error("Queue status retrieval error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve queue statuses."
    });
  }
});

// POST: Register a patient
router.post("/", async (req, res) => {
  try {
    const { patientName, priority } = req.body;

    if (!patientName || !patientName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Patient name is required"
      });
    }

    const allowedPriorities = [1, 2, 3, 4];

    if (!allowedPriorities.includes(Number(priority))) {
      return res.status(400).json({
        success: false,
        message: "Priority must be 1, 2, 3, or 4"
      });
    }

    const lastPatient = await QueueEntry.findOne()
      .sort({ queueNumber: -1 });

    const queueNumber = lastPatient
      ? lastPatient.queueNumber + 1
      : 1;

    const patient = await QueueEntry.create({
      patientName: patientName.trim(),
      priority: Number(priority),
      queueNumber
    });

    // Notify Clinic Admin on queue entry
    try {
      const priorityTitles = {
        1: "🚨 Emergency Patient in Queue",
        2: "👴 Senior Citizen in Queue",
        3: "♿ PWD Patient in Queue",
        4: "📋 Patient Added to Queue"
      };
      await Notification.create({
        title: priorityTitles[Number(priority)] || "📋 Patient Added to Queue",
        message: `${patientName.trim()} registered to queue (Queue #${queueNumber}).`,
        type: Number(priority) === 1 ? "emergency" : "queue",
        link: "#queue"
      });
    } catch (notifErr) {
      console.warn("Could not create queue notification:", notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: "Patient registered successfully",
      data: patient
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to register patient",
      error: error.message
    });
  }
});

// POST: Call the next patient
router.post("/call-next", async (req, res) => {
  try {
    const currentlyServing = await QueueEntry.findOne({
      status: "Serving"
    });

    if (currentlyServing) {
      return res.status(409).json({
        success: false,
        message: "Complete the current patient before calling the next one"
      });
    }

    const waitingPatients = await QueueEntry.find({
      status: "Waiting"
    });

    if (waitingPatients.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No waiting patients"
      });
    }

    const priorityQueue = new PriorityQueue();

    for (const patient of waitingPatients) {
      priorityQueue.insert({
        id: patient._id.toString(),
        priority: patient.priority,
        createdAt: patient.createdAt.getTime()
      });
    }

    const nextPatient = priorityQueue.extractMin();

    const updatedPatient = await QueueEntry.findOneAndUpdate(
      {
        _id: nextPatient.id,
        status: "Waiting"
      },
      {
        $set: { status: "Serving" }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedPatient) {
      return res.status(409).json({
        success: false,
        message: "Queue changed. Please try calling the next patient again."
      });
    }

    try {
      await Notification.create({
        title: "🔔 Consultation In Progress",
        message: `Queue #${updatedPatient.queueNumber} (${updatedPatient.patientName}) was called to consultation.`,
        type: "queue",
        link: "#queue"
      });
    } catch (notifErr) {
      console.warn("Could not create call-next notification:", notifErr.message);
    }

    res.json({
      success: true,
      message: "Next patient called successfully",
      data: updatedPatient
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to call next patient",
      error: error.message
    });
  }
});

// PATCH: Mark a patient as completed
router.patch("/:id/complete", async (req, res) => {
  try {
    const patient = await QueueEntry.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "Serving"
      },
      {
        $set: { status: "Completed" }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Serving patient not found"
      });
    }

    try {
      await Notification.create({
        title: "✅ Consultation Completed",
        message: `Consultation finished for Queue #${patient.queueNumber} (${patient.patientName}).`,
        type: "queue",
        link: "#queue"
      });
    } catch (notifErr) {
      console.warn("Could not create complete notification:", notifErr.message);
    }

    res.json({
      success: true,
      message: "Patient marked as completed",
      data: patient
    });
  } catch (error) {
    const invalidId = error.name === "CastError";

    res.status(invalidId ? 400 : 500).json({
      success: false,
      message: invalidId
        ? "Invalid patient ID"
        : "Failed to complete patient",
      error: error.message
    });
  }
});

module.exports = router;
