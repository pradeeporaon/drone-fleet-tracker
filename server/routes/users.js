
const express = require('express');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const {
  authenticateToken,
  requireAdmin
} = require('../middleware/auth');

const router = express.Router();

// ADMIN: Create a client account
router.post(
  '/clients',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({
          message: 'Name, email and password are required.'
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          message: 'Password must contain at least 8 characters.'
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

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
        name: name.trim(),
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
