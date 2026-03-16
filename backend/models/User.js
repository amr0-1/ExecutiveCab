const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
    phone: {
      type: String,
      trim: true,
    },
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
    resetPasswordToken: { type: String },
    resetPasswordExpire: { type: Date },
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

userSchema.methods.getResetPasswordToken = function () {
  const resetToken = require('crypto').randomBytes(20).toString('hex');
  this.resetPasswordToken = require('crypto')
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  return resetToken;
};

userSchema.index({ current_location: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
