const express = require('express');
const mongoose = require('mongoose');

const Drone = require('../models/Drone');
const FlightRequest = require('../models/FlightRequest');
const {
  authenticateToken,
  requireAdmin,
  requireClient
} = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  const filter = { workspaceId: req.user.workspaceId };

  if (req.user.role === 'client') {
    filter.clientId = req.user.userId;
  } else if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Unsupported account role.' });
  }

  const requests = await FlightRequest.find(filter)
    .populate('clientId', 'name email')
    .populate('droneId', 'serialNumber model')
    .sort({ createdAt: -1 });

  res.json({ requests });
});

router.post('/', authenticateToken, requireClient, async (req, res) => {
  const { droneId, requestedStart, requestedEnd, location, purpose, notes = '' } = req.body || {};

  if (!mongoose.isValidObjectId(droneId)) {
    return res.status(400).json({ message: 'Select a valid assigned drone.' });
  }

  if (typeof requestedStart !== 'string' || typeof requestedEnd !== 'string') {
    return res.status(400).json({ message: 'A start and end time are required.' });
  }

  const start = new Date(requestedStart);
  const end = new Date(requestedEnd);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    return res.status(400).json({ message: 'Enter valid start and end times.' });
  }
  if (start <= new Date()) {
    return res.status(400).json({ message: 'The requested start time must be in the future.' });
  }
  if (end <= start) {
    return res.status(400).json({ message: 'End time must be after start time.' });
  }

  if (typeof location !== 'string' || !location.trim() || location.trim().length > 200) {
    return res.status(400).json({ message: 'Location is required and must be 200 characters or fewer.' });
  }
  if (typeof purpose !== 'string' || !purpose.trim() || purpose.trim().length > 500) {
    return res.status(400).json({ message: 'Purpose is required and must be 500 characters or fewer.' });
  }
  if (typeof notes !== 'string' || notes.length > 1000) {
    return res.status(400).json({ message: 'Notes must be 1000 characters or fewer.' });
  }

  const drone = await Drone.findOne({
    _id: droneId,
    workspaceId: req.user.workspaceId,
    assignedClientIds: req.user.userId,
    status: 'active'
  });

  if (!drone) {
    return res.status(404).json({ message: 'Active assigned drone not found.' });
  }

  const overlappingRequest = await FlightRequest.exists({
    workspaceId: req.user.workspaceId,
    droneId: drone._id,
    status: { $in: ['pending', 'approved'] },
    requestedStart: { $lt: end },
    requestedEnd: { $gt: start }
  });

  if (overlappingRequest) {
    return res.status(409).json({ message: 'This drone already has a pending or approved request during that time.' });
  }

  const request = await FlightRequest.create({
    workspaceId: req.user.workspaceId,
    clientId: req.user.userId,
    droneId: drone._id,
    requestedStart: start,
    requestedEnd: end,
    location: location.trim(),
    purpose: purpose.trim(),
    notes: notes.trim()
  });

  await request.populate([
    { path: 'clientId', select: 'name email' },
    { path: 'droneId', select: 'serialNumber model' }
  ]);

  res.status(201).json({ message: 'Flight request submitted.', request });
});

router.patch('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid flight request ID.' });
  }

  const { status } = req.body || {};
  if (!['approved', 'rejected', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Choose an allowed request status.' });
  }

  const request = await FlightRequest.findOne({
    _id: req.params.id,
    workspaceId: req.user.workspaceId
  });

  if (!request) {
    return res.status(404).json({ message: 'Flight request not found.' });
  }

  if (status === 'approved') {
    const conflictingRequest = await FlightRequest.exists({
      _id: { $ne: request._id },
      workspaceId: req.user.workspaceId,
      droneId: request.droneId,
      status: 'approved',
      requestedStart: { $lt: request.requestedEnd },
      requestedEnd: { $gt: request.requestedStart }
    });
    if (conflictingRequest) {
      return res.status(409).json({ message: 'Another pending or approved request overlaps this flight.' });
    }
  }

  const allowedTransitions = {
    pending: ['approved', 'rejected'],
    approved: ['completed'],
    rejected: [],
    completed: []
  };

  if (!allowedTransitions[request.status]?.includes(status)) {
    return res.status(409).json({ message: `A ${request.status} request cannot be changed to ${status}.` });
  }

  request.status = status;
  await request.save();
  await request.populate([
    { path: 'clientId', select: 'name email' },
    { path: 'droneId', select: 'serialNumber model' }
  ]);

  res.json({ message: 'Flight request updated.', request });
});

module.exports = router;
