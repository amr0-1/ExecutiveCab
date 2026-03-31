const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isBlacklisted } = require('./tokenBlacklist');

/**
 * Protect routes — verifies JWT and attaches user to req.user
 */
const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized — no token provided',
      });
    }

    if (isBlacklisted(token)) {
      return res.status(401).json({
        success: false,
        message: 'Session expired',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized — user no longer exists',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    // Distinguish expired tokens so the frontend can trigger re-auth
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired — please log in again',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Not authorized — token invalid',
      code: 'TOKEN_INVALID',
    });
  }
};

/**
 * Restrict access to specific roles
 * Usage: restrictTo('admin', 'super_admin')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden — role '${req.user.role}' does not have access to this resource`,
      });
    }
    next();
  };
};

module.exports = { protect, restrictTo };
