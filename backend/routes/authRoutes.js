const express = require('express');
const router = express.Router();
const { register, login, createAdmin, forgotPassword, resetPassword, driverActivate, registerDriver, validateReuploadToken, submitReuploadDocuments } = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const { addToBlacklist } = require('../middleware/tokenBlacklist');
const { uploadDriverDocuments } = require('../middleware/uploadMiddleware');

// Public routes
router.post('/register', register);
router.post('/register-driver', uploadDriverDocuments, registerDriver);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword);
router.patch('/driver-activate/:token', driverActivate);

// Driver document reupload routes
router.get('/driver-reupload/:token', validateReuploadToken);
router.patch('/driver-reupload/:token', uploadDriverDocuments, submitReuploadDocuments);

// Logout — blacklist the current token
router.post('/logout', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) addToBlacklist(token);
  res.status(200).json({ success: true, message: 'Logged out' });
});

// Protected: only super_admin can create admin accounts
router.post('/create-admin', protect, restrictTo('super_admin'), createAdmin);

module.exports = router;
