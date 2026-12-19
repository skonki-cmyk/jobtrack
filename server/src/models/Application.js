const mongoose = require('mongoose');
const { STATUSES, PRIORITIES, LIMITS } = require('../constants');

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [LIMITS.company, `Company must be at most ${LIMITS.company} characters`],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [LIMITS.role, `Role must be at most ${LIMITS.role} characters`],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'applied',
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: 'Priority must be one of: ' + PRIORITIES.join(', ') },
      default: 'medium',
    },
    location: { type: String, trim: true, maxlength: LIMITS.location, default: '' },
    jobUrl: { type: String, trim: true, maxlength: LIMITS.jobUrl, default: '' },
    appliedDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: LIMITS.notes, default: '' },
    followUpDate: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

// Supports the default list query (filter by status, newest first) and company sorting.
applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ company: 1 });

module.exports = mongoose.model('Application', applicationSchema);
