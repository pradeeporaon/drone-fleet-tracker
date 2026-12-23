
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Verify whether the user has a valid login token.
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const [scheme, token] = typeof authHeader === 'string' ? authHeader.split(' ') : [];

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return res.status(401).json({
      message: 'Access denied. Please log in.'
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Authentication is not configured.' });
  }

  // Verify the token using our secret key.
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err || !decoded || typeof decoded !== 'object') {
      return res.status(403).json({
        message: 'Invalid or expired token.'
      });
    }

    if (
      !mongoose.isValidObjectId(decoded.userId) ||
      !mongoose.isValidObjectId(decoded.workspaceId) ||
      !['admin', 'client'].includes(decoded.role)
    ) {
      return res.status(403).json({ message: 'Invalid or expired token.' });
    }

    req.user = decoded;
    next();
  });
}

// Allow only administrators.
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Admin access required.'
    });
  }

  next();
}

function requireClient(req, res, next) {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Client access required.' });
  }

  next();
}

module.exports = {
  authenticateToken,
  requireAdmin,
  requireClient
};
