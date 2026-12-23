const mongoose = require('mongoose');

const flightRequestSchema = new mongoose.Schema({
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true,
    index: true
  },

  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  droneId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Drone',
    required: true,
    index: true
  },

  requestedStart: {
    type: Date,
    required: true
  },

  requestedEnd: {
    type: Date,
    required: true
  },

  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },

  purpose: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },

  notes: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending',
    required: true
  }
}, {
  timestamps: true
});

flightRequestSchema.pre('validate', function validateWindow() {
  if (this.requestedStart && this.requestedEnd && this.requestedEnd <= this.requestedStart) {
    this.invalidate('requestedEnd', 'End time must be after start time.');
  }
});

flightRequestSchema.index({ workspaceId: 1, status: 1, requestedStart: 1 });

module.exports = mongoose.model('FlightRequest', flightRequestSchema);
