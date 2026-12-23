const {
  authenticateToken,
  requireAdmin
} = require('./middleware/auth');

const userRoutes = require('./routes/users');
const authRoutes = require('./routes/auth');
const flightRequestRoutes = require('./routes/flightRequests');
const cors = require('cors');
const express = require('express');
const Drone = require('./models/Drone');
const app = express();


const User = require('./models/User');
const mongoose = require('mongoose');



// Parse the incoming JSON so routes can access req.body.
app.use(cors());
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', authRoutes); // new added one for authencation
app.use('/api/users', userRoutes);//client1
app.use('/api/flight-requests', flightRequestRoutes);

app.get('/api/health', (req, res) => res.json({ message: 'yayyyy..Drone Fleet API is running' }));


const droneAuth = [authenticateToken];


// GET: Retrieve drones based on user role and assignment
app.get('/api/drones', ...droneAuth, async (req, res) => {

  const filter = {
    workspaceId: req.user.workspaceId
  };

  // Clients can only see drones assigned to them.
  if (req.user.role === 'client') {
    filter.assignedClientIds = req.user.userId;
  }

  const drones = await Drone.find(filter)
    .sort({ createdAt: -1 });

  res.json(drones);
});



// GET: Retrieve one drone based on user role and assignment
app.get('/api/drones/:id', ...droneAuth, async (req, res) => {

  const filter = {
    _id: req.params.id,
    workspaceId: req.user.workspaceId
  };

  // Clients can access only drones assigned to them.
  if (req.user.role === 'client') {
    filter.assignedClientIds = req.user.userId;
  }

  const drone = await Drone.findOne(filter);

  if (!drone) {
    return res.status(404).json({
      message: 'Drone not found'
    });
  }

  res.json(drone);
});



// POST: Create a drone (admin only)
app.post(
  '/api/drones',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const { serialNumber, model, status, flightHours } = req.body || {};

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'A JSON object is required.' });
    }

    if (
      typeof serialNumber !== 'string' ||
      !serialNumber.trim() ||
      typeof model !== 'string' ||
      !model.trim()
    ) {
      return res.status(400).json({
        message: 'serialNumber and model must be non-empty strings'
      });
    }

    if (serialNumber.trim().length > 80 || model.trim().length > 100) {
      return res.status(400).json({ message: 'Serial number or model is too long.' });
    }

    if (status !== undefined && !['active', 'under_maintenance', 'retired'].includes(status)) {
      return res.status(400).json({ message: 'Choose a valid drone status.' });
    }

    if (
      flightHours !== undefined &&
      (typeof flightHours !== 'number' ||
        !Number.isFinite(flightHours) ||
        flightHours < 0)
    ) {
      return res.status(400).json({
        message: 'flightHours must be a non-negative number'
      });
    }

    const drone = await Drone.create({
      serialNumber,
      model,
      status,
      flightHours,
      workspaceId: req.user.workspaceId
    });

    res.status(201).json(drone);
  }
);





// PUT: Assign a drone to a client (admin only)
app.put(
  '/api/drones/:id/assign',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const { clientId } = req.body || {};

    // Validate client ID
    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({
        message: 'Valid client ID is required.'
      });
    }

    // Check whether the drone belongs to this admin's workspace
    const drone = await Drone.findOne({
      _id: req.params.id,
      workspaceId: req.user.workspaceId
    });

    if (!drone) {
      return res.status(404).json({
        message: 'Drone not found.'
      });
    }

    // Check whether the client belongs to the same workspace
    const client = await User.findOne({
      _id: clientId,
      role: 'client',
      workspaceId: req.user.workspaceId
    });

    if (!client) {
      return res.status(404).json({
        message: 'Client not found in your workspace.'
      });
    }

    // Assign client without creating duplicate assignments
    const updatedDrone = await Drone.findOneAndUpdate(
      {
        _id: req.params.id,
        workspaceId: req.user.workspaceId
      },
      {
        $addToSet: {
          assignedClientIds: client._id
        }
      },
      {
        new: true
      }
    );

    res.json({
      message: 'Drone assigned successfully.',
      drone: updatedDrone
    });
  }
);




// PUT: Unassign a drone from a client (admin only)
app.put(
  '/api/drones/:id/unassign',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const { clientId } = req.body || {};

    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({
        message: 'Valid client ID is required.'
      });
    }

    // Find drone inside the admin's workspace
    const drone = await Drone.findOneAndUpdate(
      {
        _id: req.params.id,
        workspaceId: req.user.workspaceId
      },
      {
        $pull: {
          assignedClientIds: clientId
        }
      },
      {
        new: true
      }
    );

    if (!drone) {
      return res.status(404).json({
        message: 'Drone not found.'
      });
    }

    res.json({
      message: 'Drone unassigned successfully.',
      drone
    });
  }
);




// PUT: Update a drone (admin only)
app.put(
  '/api/drones/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'A JSON object is required.' });
    }

    const allowedFields = [
      'serialNumber',
      'model',
      'status',
      'flightHours'
    ];

    const unknownFields = Object.keys(req.body).filter((key) => !allowedFields.includes(key));
    if (unknownFields.length) {
      return res.status(400).json({ message: 'Update includes unsupported fields.' });
    }

    const updates = Object.fromEntries(Object.entries(req.body));

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid fields provided for update'
      });
    }

    if (updates.serialNumber !== undefined && (typeof updates.serialNumber !== 'string' || !updates.serialNumber.trim() || updates.serialNumber.trim().length > 80)) {
      return res.status(400).json({ message: 'Serial number must be 1 to 80 characters.' });
    }
    if (updates.model !== undefined && (typeof updates.model !== 'string' || !updates.model.trim() || updates.model.trim().length > 100)) {
      return res.status(400).json({ message: 'Model must be 1 to 100 characters.' });
    }
    if (updates.status !== undefined && !['active', 'under_maintenance', 'retired'].includes(updates.status)) {
      return res.status(400).json({ message: 'Choose a valid drone status.' });
    }
    if (updates.flightHours !== undefined && (typeof updates.flightHours !== 'number' || !Number.isFinite(updates.flightHours) || updates.flightHours < 0)) {
      return res.status(400).json({ message: 'Flight hours must be a non-negative number.' });
    }

    const drone = await Drone.findOneAndUpdate(
      {
        _id: req.params.id,
        workspaceId: req.user.workspaceId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!drone) {
      return res.status(404).json({
        message: 'Drone not found'
      });
    }

    res.json({
      message: 'Drone updated successfully',
      drone
    });
  }
);

// DELETE: Remove a drone (admin only)
app.delete(
  '/api/drones/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const drone = await Drone.findOneAndDelete({
      _id: req.params.id,
      workspaceId: req.user.workspaceId
    });

    if (!drone) {
      return res.status(404).json({
        message: 'Drone not found'
      });
    }

    res.json({
      message: 'Drone deleted successfully'
    });
  }
);





app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Serial number already registered in this workspace' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  if (err.name === 'CastError') {
  return res.status(400).json({ message: 'Invalid drone ID' });
}
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  console.error(err.message);
  res.status(500).json({ message: 'Server error' });
});
module.exports = app;
