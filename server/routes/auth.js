
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const Workspace = require('../models/Workspace');

const router = express.Router();

function isValidEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ADMIN REGISTRATION
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, workspaceName } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof workspaceName !== 'string'
    ) {
      return res.status(400).json({
        message: 'All fields are required.'
      });
    }

    const cleanName = name.trim();
    const cleanWorkspaceName = workspaceName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!cleanName || cleanName.length > 100 || !cleanWorkspaceName || cleanWorkspaceName.length > 100 || !isValidEmail(normalizedEmail)) {
      return res.status(400).json({ message: 'Enter a valid name, email and workspace name.' });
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

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Pre-generate IDs to connect the user and workspace.
    const userId = new mongoose.Types.ObjectId();
    const workspaceId = new mongoose.Types.ObjectId();

    await Workspace.create({
      _id: workspaceId,
      name: cleanWorkspaceName,
      ownerId: userId
    });

    let user;

    try {
      user = await User.create({
        _id: userId,
        name: cleanName,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'admin',
        workspaceId
      });
    } catch (error) {
      // Remove the workspace if user creation fails.
      await Workspace.deleteOne({ _id: workspaceId });
      throw error;
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        workspaceId: user.workspaceId
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      message: 'Admin account created successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: user.workspaceId
      }
    });

  } catch (error) {
    console.error('Registration error:', error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.'
      });
    }

    return res.status(500).json({
      message: 'Registration failed.'
    });
  }
});

// USER LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        workspaceId: user.workspaceId
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: user.workspaceId
      }
    });

  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      message: 'Login failed.'
    });
  }
});

module.exports = router;
