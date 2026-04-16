const User = require('../models/User');

// ─── Sanitize user object for response ──────────────────────────────────────────
const sanitize = (user) => {
  const obj = user.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

// ─── 1. GET PROFILE ─────────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profilePhoto: user.profilePhoto,
        savedAddresses: user.savedAddresses,
        savedPaymentMethods: user.savedPaymentMethods,
        ...(user.role === 'driver' && user.driver_profile ? { driver_profile: user.driver_profile } : {}),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 2. UPDATE PERSONAL INFO ────────────────────────────────────────────────────
exports.updatePersonalInfo = async (req, res) => {
  try {
    const { name, phone } = req.body;

    // Email changes NOT allowed
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.name = name.trim();
    if (phone !== undefined) user.phone = phone;

    await user.save();

    res.status(200).json({ success: true, user: sanitize(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 3. UPDATE PROFILE PHOTO ────────────────────────────────────────────────────
exports.updateProfilePhoto = async (req, res) => {
  try {
    const { photo } = req.body;

    if (!photo) {
      return res.status(400).json({ success: false, message: 'Photo is required' });
    }

    // Max size guard: reject if string length > 2 MB
    const MAX_SIZE = 2 * 1024 * 1024; // 2 MB in characters
    if (photo.length > MAX_SIZE) {
      return res.status(413).json({
        success: false,
        message: 'Photo exceeds maximum size of 2 MB',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePhoto: photo },
      { returnDocument: 'after' }
    );

    res.status(200).json({ success: true, profilePhoto: user.profilePhoto });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 4. CHANGE PASSWORD ─────────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Both currentPassword and newPassword are required',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters',
      });
    }

    // Fetch user with password (select: false by default)
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Assign and save — pre-save hook handles hashing
    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 5. ADD SAVED ADDRESS ───────────────────────────────────────────────────────
exports.addSavedAddress = async (req, res) => {
  try {
    const { label, address, coords } = req.body;

    if (!label || !address) {
      return res.status(400).json({
        success: false,
        message: 'Label and address are required',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $push: { savedAddresses: { label, address, coords } } },
      { returnDocument: 'after' }
    );

    res.status(201).json({ success: true, savedAddresses: user.savedAddresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 6. DELETE SAVED ADDRESS ────────────────────────────────────────────────────
exports.deleteSavedAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { savedAddresses: { _id: addressId } } },
      { returnDocument: 'after' }
    );

    res.status(200).json({ success: true, savedAddresses: user.savedAddresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 7. ADD PAYMENT METHOD ──────────────────────────────────────────────────────
exports.addPaymentMethod = async (req, res) => {
  try {
    const { cardType, lastFour, expiry } = req.body;

    // Validate lastFour: exactly 4 numeric characters
    if (!lastFour || !/^\d{4}$/.test(lastFour)) {
      return res.status(400).json({
        success: false,
        message: 'lastFour must be exactly 4 numeric characters',
      });
    }

    // Validate expiry: MM/YY format
    if (!expiry || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      return res.status(400).json({
        success: false,
        message: 'Expiry must be in MM/YY format',
      });
    }

    if (!cardType) {
      return res.status(400).json({
        success: false,
        message: 'Card type is required',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $push: { savedPaymentMethods: { cardType, lastFour, expiry } } },
      { returnDocument: 'after' }
    );

    res.status(201).json({ success: true, savedPaymentMethods: user.savedPaymentMethods });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 8. DELETE PAYMENT METHOD ───────────────────────────────────────────────────
exports.deletePaymentMethod = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { savedPaymentMethods: { _id: paymentId } } },
      { returnDocument: 'after' }
    );

    res.status(200).json({ success: true, savedPaymentMethods: user.savedPaymentMethods });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
