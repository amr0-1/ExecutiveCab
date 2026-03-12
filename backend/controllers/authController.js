const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// Strip password & return user + token response
const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);

  // Remove password from output
  const userObj = user.toObject();
  delete userObj.password;

  res.status(statusCode).json({
    success: true,
    token,
    user: userObj,
  });
};

// ─── PUBLIC: Register ──────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, role, driver_profile } = req.body;

    // SECURITY: Block admin / super_admin creation via public route
    let safeRole = role || 'passenger';
    if (safeRole === 'admin' || safeRole === 'super_admin') {
      return res.status(403).json({
        success: false,
        message:
          'Forbidden — admin and super_admin accounts cannot be created via public registration',
      });
    }

    // Validate role
    if (!['passenger', 'driver'].includes(safeRole)) {
      safeRole = 'passenger';
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // Build user payload
    const userData = { name, email, password, phone, role: safeRole };

    // Attach driver profile only for drivers
    if (safeRole === 'driver') {
      if (!driver_profile) {
        return res.status(400).json({
          success: false,
          message: 'driver_profile is required when registering as a driver',
        });
      }
      userData.driver_profile = driver_profile;
    }

    const user = await User.create(userData);
    createSendToken(user, 201, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Unified Login ─────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Explicitly select password (excluded by default)
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    createSendToken(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PROTECTED: Create Admin (super_admin only) ───────────────────────────────
exports.createAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const admin = await User.create({
      name,
      email,
      password,
      phone,
      role: 'admin',
    });

    const adminObj = admin.toObject();
    delete adminObj.password;

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      user: adminObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
