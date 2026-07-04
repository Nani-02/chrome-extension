const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null means global system default
      index: true
    },
    domain: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ['productive', 'neutral', 'unproductive'],
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    color: {
      type: String,
      default: '#94a3b8' // Slate color default
    }
  },
  {
    timestamps: true
  }
);

// Each user can have only one mapping per domain
CategorySchema.index({ userId: 1, domain: 1 }, { unique: true });

module.exports = mongoose.model('Category', CategorySchema);
