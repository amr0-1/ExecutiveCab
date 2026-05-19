const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
  },
  rideId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ride',
    default: null,
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  status: {
    type: String,
    enum: ['open', 'in_review', 'resolved', 'closed'],
    default: 'open',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
  category: {
    type: String,
    enum: [
      'driver_behavior',
      'passenger_behavior',
      'vehicle_condition',
      'route_issue',
      'fare_dispute',
      'safety_concern',
      'app_issue',
      'other',
    ],
    default: 'other',
  },
  adminNotes: {
    type: String,
    trim: true,
    default: null,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, { timestamps: true });

// Index for efficient querying
complaintSchema.index({ user: 1, createdAt: -1 });
complaintSchema.index({ status: 1, priority: -1 });
complaintSchema.index({ rideId: 1 });

// Pre-save middleware to set resolvedAt when status changes to resolved
complaintSchema.pre('save', function() {
  if (this.isModified('status') && this.status === 'resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
});

// Virtual for ticket ID
complaintSchema.virtual('ticketId').get(function() {
  return `CMP-${this._id.toString().slice(-8).toUpperCase()}`;
});

// Ensure virtuals are included in JSON
complaintSchema.set('toJSON', { virtuals: true });
complaintSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Complaint', complaintSchema);
