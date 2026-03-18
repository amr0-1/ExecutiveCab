const express = require('express');
const router = express.Router();
const { register, login, createAdmin, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const { addToBlacklist } = require('../middleware/tokenBlacklist');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Logout — blacklist the current token
router.post('/logout', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) addToBlacklist(token);
  res.status(200).json({ success: true, message: 'Logged out' });
});

// Protected: only super_admin can create admin accounts
router.post('/create-admin', protect, restrictTo('super_admin'), createAdmin);

// Public: password reset
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);

module.exports = router;
