const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    website: {
      type: String,
      trim: true,
      default: 'Unknown Website'
    },
    domain: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    category: {
      type: String,
      enum: ['productive', 'neutral', 'unproductive'],
      default: 'neutral',
      index: true
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    },
    duration: {
      type: Number, // duration in seconds
      required: true
    },
    date: {
      type: String, // format YYYY-MM-DD
      required: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Compound index to help fetch aggregated stats for a user by date quickly
ActivityLogSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
