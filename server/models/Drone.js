
const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  serialNumber: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
    
  },

  model: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  status: {
    type: String,
    enum: ['active', 'under_maintenance', 'retired'],
    default: 'active'
  },

  flightHours: {
    type: Number,
    min: 0,
    default: 0
  },

  // Identifies which workspace owns this drone.
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true
  },

  // Clients in the same workspace who are allowed to access this drone.
  assignedClientIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

//serial number must be unique within each workspace
schema.index(
  { workspaceId: 1, serialNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model('Drone', schema);
