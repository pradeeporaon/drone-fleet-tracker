
const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const User = require('../models/User');
const Drone = require('../models/Drone');
const {
  authenticateToken,
  requireAdmin
} = require('../middleware/auth');

const router = express.Router();

function isValidEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ADMIN: List client accounts in the current workspace.
router.get('/clients', authenticateToken, requireAdmin, async (req, res) => {
  const clients = await User.find({
    role: 'client',
    workspaceId: req.user.workspaceId
  }).select('_id name email createdAt').sort({ createdAt: -1 });

  const clientIds = clients.map((client) => client._id);
  const drones = await Drone.find({
    workspaceId: req.user.workspaceId,
    assignedClientIds: { $in: clientIds }
  }).select('assignedClientIds');

  const assignmentCounts = new Map(clientIds.map((id) => [String(id), 0]));
  for (const drone of drones) {
    for (const assignedClientId of drone.assignedClientIds) {
      const id = String(assignedClientId);
      if (assignmentCounts.has(id)) assignmentCounts.set(id, assignmentCounts.get(id) + 1);
    }
  }

  res.json({
    clients: clients.map((client) => ({
      id: client._id,
      name: client.name,
      email: client.email,
      createdAt: client.createdAt,
      assignedDroneCount: assignmentCounts.get(String(client._id)) || 0
    }))
  });
});

// ADMIN: Update a client profile without allowing role or workspace changes.
router.patch('/clients/:id', authenticateToken, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid client ID.' });
  }

  const { name, email } = req.body || {};
  if (typeof name !== 'string' || typeof email !== 'string') {
    return res.status(400).json({ message: 'Name and email are required.' });
  }

  const cleanName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!cleanName || cleanName.length > 100 || !isValidEmail(normalizedEmail)) {
    return res.status(400).json({ message: 'Enter a valid name and email address.' });
  }

  try {
    const client = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'client', workspaceId: req.user.workspaceId },
      { $set: { name: cleanName, email: normalizedEmail } },
      { new: true, runValidators: true }
    ).select('_id name email workspaceId');

    if (!client) return res.status(404).json({ message: 'Client not found in your workspace.' });
    return res.json({
      message: 'Client account updated.',
      client: { id: client._id, name: client.name, email: client.email }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Client update error:', error.message);
    return res.status(500).json({ message: 'Failed to update client account.' });
  }
});

// ADMIN: Create a client account
router.post(
  '/clients',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { name, email, password } = req.body || {};

      if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
          message: 'Name, email and password are required.'
        });
      }

      const cleanName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();
      if (!cleanName || cleanName.length > 100 || !isValidEmail(normalizedEmail)) {
        return res.status(400).json({ message: 'Enter a valid name and email address.' });
      }

      if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({
          message: 'Password must contain 8 to 72 UTF-8 bytes.'
        });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail
      });

      if (existingUser) {
        return res.status(409).json({
          message: 'An account with this email already exists.'
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const client = await User.create({
        name: cleanName,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'client',

        // Take workspace from the verified JWT.
        // Never accept workspaceId from the request body.
        workspaceId: req.user.workspaceId
      });

      return res.status(201).json({
        message: 'Client account created successfully.',
        client: {
          id: client._id,
          name: client.name,
          email: client.email,
          role: client.role,
          workspaceId: client.workspaceId
        }
      });

    } catch (error) {
      console.error('Client creation error:', error.message);

      if (error.code === 11000) {
        return res.status(409).json({
          message: 'An account with this email already exists.'
        });
      }

      return res.status(500).json({
        message: 'Failed to create client account.'
      });
    }
  }
);

module.exports = router;
