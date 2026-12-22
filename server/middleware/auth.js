
const jwt = require('jsonwebtoken');

// Verify whether the user has a valid login token.
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Check whether the token exists.
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      message: 'Access denied. Please log in.'
    });
  }

  // Verify the token using our secret key.
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: 'Invalid or expired token.'
      });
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

module.exports = {
  authenticateToken,
  requireAdmin
};
