const mongoose = require("mongoose");

const queueEntrySchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: true,
      trim: true
    },

    priority: {
      type: Number,
      required: true,
      enum: [1, 2, 3, 4]
    },

    queueNumber: {
      type: Number,
      required: true
    },

    status: {
      type: String,
      enum: ["Waiting", "Serving", "Completed"],
      default: "Waiting"
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "QueueEntry",
  queueEntrySchema
);