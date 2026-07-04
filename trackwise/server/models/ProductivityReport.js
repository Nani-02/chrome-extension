const mongoose = require('mongoose');

const ProductivityReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    date: {
      type: String, // format YYYY-MM-DD
      required: true
    },
    dailyTime: {
      productive: { type: Number, default: 0 }, // in seconds
      neutral: { type: Number, default: 0 },
      unproductive: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    weeklyTime: {
      productive: { type: Number, default: 0 },
      neutral: { type: Number, default: 0 },
      unproductive: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    monthlyTime: {
      productive: { type: Number, default: 0 },
      neutral: { type: Number, default: 0 },
      unproductive: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    productivityScore: {
      type: Number, // calculated scale: 0-100
      required: true,
      default: 0
    },
    generatedDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

ProductivityReportSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('ProductivityReport', ProductivityReportSchema);
