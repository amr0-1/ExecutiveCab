const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] },
  },
  { _id: false }
);

const driverProfileSchema = new mongoose.Schema(
  {
    vehicle: {
      make: { type: String, trim: true },
      model: { type: String, trim: true },
      license_plate: { type: String, trim: true },
      color: { type: String, trim: true },
      tier: {
        type: String,
        enum: ['Economy', 'Executive', 'Luxury SUV'],
        default: 'Economy',
      },
    },
    documents: {
      license: { type: String, default: '' },
      registration: { type: String, default: '' },
      insurance: { type: String, default: '' },
    },
    account_status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended', 'reupload_required'],
      default: 'pending',
    },
    rejection_reason: { type: String, default: '' },
    reupload_reason: { type: String, default: '' },
    is_online: { type: Boolean, default: false },
    is_available: { type: Boolean, default: false },
    average_rating: { type: Number, default: 5.0, min: 0, max: 5 },
    total_trips: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    profilePhoto: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    savedAddresses: [
      {
        label: { type: String },
        address: { type: String },
        coords: {
          lat: { type: Number },
          lng: { type: Number },
        },
      },
    ],
    savedPaymentMethods: [
      {
        cardType: { type: String },
        lastFour: { type: String },
        expiry: { type: String },
      },
    ],
    role: {
      type: String,
      enum: ['passenger', 'driver', 'admin', 'super_admin'],
      default: 'passenger',
    },
    driver_profile: {
      type: driverProfileSchema,
      default: null,
    },
    current_location: {
      type: pointSchema,
      default: null,
    },
    active_ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      default: null,
    },
    passwordResetToken: String,
    passwordResetExpires: Date,
    activationToken: String,
    activationExpires: Date,
    reuploadToken: String,
    reuploadExpires: Date,
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare candidate password with stored hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate and hash password reset token
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

// Generate and hash activation token (valid for 7 days)
userSchema.methods.createActivationToken = function () {
  const activationToken = crypto.randomBytes(32).toString('hex');

  this.activationToken = crypto
    .createHash('sha256')
    .update(activationToken)
    .digest('hex');

  this.activationExpires = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days

  return activationToken;
};

// Generate and hash reupload token (valid for 7 days)
userSchema.methods.createReuploadToken = function () {
  const reuploadToken = crypto.randomBytes(32).toString('hex');

  this.reuploadToken = crypto
    .createHash('sha256')
    .update(reuploadToken)
    .digest('hex');

  this.reuploadExpires = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days

  return reuploadToken;
};

userSchema.index({ current_location: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
