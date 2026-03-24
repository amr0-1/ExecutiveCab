const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getProfile,
  updatePersonalInfo,
  updateProfilePhoto,
  changePassword,
  addSavedAddress,
  deleteSavedAddress,
  addPaymentMethod,
  deletePaymentMethod,
} = require('../controllers/profileController');

// All profile routes are protected
router.use(protect);

router.get('/', getProfile);
router.put('/personal', updatePersonalInfo);
router.post('/photo', updateProfilePhoto);
router.put('/password', changePassword);
router.post('/addresses', addSavedAddress);
router.delete('/addresses/:addressId', deleteSavedAddress);
router.post('/payments', addPaymentMethod);
router.delete('/payments/:paymentId', deletePaymentMethod);

module.exports = router;
