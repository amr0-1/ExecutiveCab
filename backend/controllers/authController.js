const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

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
      
      // Drivers don't provide a password at registration in the JWT activation flow; assign a secure dummy one
      userData.password = crypto.randomBytes(32).toString('hex');
    }

    const user = await User.create(userData);

    // Drivers must wait for admin approval — do not issue a JWT
    if (safeRole === 'driver') {
      return res.status(201).json({
        success: true,
        message: 'Driver registration successful. Your account is pending admin approval.',
        pendingApproval: true,
      });
    }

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

    // ── Driver account-status gate ───────────────────────────────────────
    if (user.role === 'driver' && user.driver_profile) {
      const status = user.driver_profile.account_status || 'pending';

      if (status === 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Your driver account is pending Admin verification.',
          code: 'DRIVER_PENDING',
        });
      }
      if (status === 'rejected') {
        return res.status(403).json({
          success: false,
          message: 'Your driver application has been rejected. Please contact support.',
          code: 'DRIVER_REJECTED',
        });
      }
      if (status === 'reupload_required') {
        return res.status(403).json({
          success: false,
          message: 'Your documents need attention. Please check your email for the reupload link.',
          code: 'DRIVER_REUPLOAD_REQUIRED',
        });
      }
      if (status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'Your driver account has been suspended. Please contact support.',
          code: 'DRIVER_SUSPENDED',
        });
      }
    }

    createSendToken(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Forgot Password ───────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email address',
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user found with that email address',
      });
    }

    // Generate random reset token
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // Send it to user's email
    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Plain-text fallback
    const message = `You requested a password reset for your ExecutiveCab account.\n\nReset your password here:\n${resetURL}\n\nThis link expires in 10 minutes.\nIf you did not request this, please ignore this email.`;

    // Professional branded HTML template
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password — ExecutiveCab</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #0a0a0a;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="520" style="max-width: 520px; width: 100%;">

          <!-- Logo / Brand -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <span style="font-size: 22px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; color: #e8e4df;">
                EXECUTIVE
              </span>
              <span style="font-size: 10px; font-weight: 300; letter-spacing: 0.5em; text-transform: uppercase; color: rgba(255,255,255,0.3); margin-left: 6px;">
                RIDE
              </span>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background: linear-gradient(180deg, #1a1a1a 0%, #141414 100%); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 48px 40px;">

              <!-- Decorative line -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 32px;">
                    <div style="width: 60px; height: 1px; background: linear-gradient(90deg, transparent, rgba(201,169,110,0.4), transparent);"></div>
                  </td>
                </tr>
              </table>

              <!-- Heading -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 8px;">
                    <span style="font-size: 10px; font-weight: 600; letter-spacing: 0.35em; text-transform: uppercase; color: rgba(201,169,110,0.5);">
                      ACCOUNT SECURITY
                    </span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom: 24px;">
                    <h1 style="margin: 0; font-size: 28px; font-weight: 600; color: #e8e8e8; letter-spacing: -0.01em;">
                      Reset Your Password
                    </h1>
                  </td>
                </tr>
              </table>

              <!-- Body text -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 32px;">
                    <p style="margin: 0; font-size: 14px; line-height: 1.7; color: rgba(255,255,255,0.45); max-width: 380px;">
                      We received a request to reset the password for your ExecutiveCab account associated with
                      <strong style="color: rgba(255,255,255,0.65);">${user.email}</strong>.
                      Click the button below to create a new password.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 32px;">
                    <a href="${resetURL}"
                       target="_blank"
                       style="display: inline-block; padding: 16px 48px; background: linear-gradient(135deg, #C9A96E 0%, #a8893d 100%); color: #0a0a0a; font-size: 12px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 24px rgba(201,169,110,0.25);">
                      RESET PASSWORD
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Expiry notice -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 24px;">
                    <p style="margin: 0; font-size: 12px; color: rgba(255,255,255,0.25); line-height: 1.6;">
                      This link will expire in <strong style="color: rgba(201,169,110,0.6);">10 minutes</strong>.
                      <br>If you did not request this reset, no action is needed.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- URL fallback -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 24px;">
                    <p style="margin: 0; font-size: 11px; color: rgba(255,255,255,0.2); line-height: 1.6; word-break: break-all;">
                      If the button doesn't work, copy and paste this link into your browser:
                      <br>
                      <a href="${resetURL}" style="color: rgba(201,169,110,0.5); text-decoration: underline;">${resetURL}</a>
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top: 32px;">
              <p style="margin: 0; font-size: 11px; color: rgba(255,255,255,0.15); line-height: 1.6;">
                © ${new Date().getFullYear()} ExecutiveCab. All rights reserved.
                <br>This is an automated message — please do not reply.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    try {
      await sendEmail({
        email: user.email,
        subject: 'ExecutiveCab — Reset Your Password',
        message,
        html,
      });

      res.status(200).json({
        success: true,
        message: 'Password reset link sent to email',
      });
    } catch (err) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });

      return res.status(500).json({
        success: false,
        message: 'There was an error sending the email. Try again later.',
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Reset Password ────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    // 1) Get user based on token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    // 2) If token not valid or expired, return error
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token is invalid or has expired',
      });
    }

    // 3) Update password
    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // 4) Log user in -> send JWT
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

// ─── driverActivate — Setup password via token ───────────────────────────────
exports.driverActivate = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, message: 'Please provide a password' });
    }

    // Hash the raw token to compare with database
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      activationToken: hashedToken,
      activationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Activation link is invalid or has expired',
      });
    }

    // Check account status again just to be safe
    if (user.role === 'driver' && user.driver_profile?.account_status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Your account is not approved.',
      });
    }

    // Set new password
    user.password = password;
    user.activationToken = undefined;
    user.activationExpires = undefined;

    await user.save(); // pre-save hook will hash the new password

    // Log the user in
    createSendToken(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Driver Registration with Document Upload ────────────────────────
exports.registerDriver = async (req, res) => {
  try {
    const { name, email, vehicleModel, vehicleType, plate } = req.body;

    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // Process uploaded files
    const documents = {
      license: '',
      registration: '',
      insurance: '',
    };

    if (req.files) {
      if (req.files.license && req.files.license[0]) {
        documents.license = `/uploads/documents/${req.files.license[0].filename}`;
      }
      if (req.files.registration && req.files.registration[0]) {
        documents.registration = `/uploads/documents/${req.files.registration[0].filename}`;
      }
      if (req.files.insurance && req.files.insurance[0]) {
        documents.insurance = `/uploads/documents/${req.files.insurance[0].filename}`;
      }
    }

    // Build driver profile
    const driver_profile = {
      vehicle: {
        model: vehicleModel || '',
        license_plate: plate || '',
        tier: vehicleType === 'Luxury' || vehicleType === 'Luxury SUV'
          ? 'Luxury SUV'
          : vehicleType === 'SUV' || vehicleType === 'Executive'
            ? 'Executive'
            : 'Economy',
      },
      documents,
      account_status: 'pending',
    };

    // Create user with a random password (driver will set password after approval)
    const userData = {
      name,
      email,
      password: crypto.randomBytes(32).toString('hex'),
      role: 'driver',
      driver_profile,
    };

    const user = await User.create(userData);

    res.status(201).json({
      success: true,
      message: 'Driver registration successful. Your account is pending admin approval.',
      pendingApproval: true,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Validate Reupload Token & Get Driver Info ────────────────────────
exports.validateReuploadToken = async (req, res) => {
  try {
    const { token } = req.params;

    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      reuploadToken: hashedToken,
      reuploadExpires: { $gt: Date.now() },
      role: 'driver',
    }).select('-password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reupload link is invalid or has expired',
      });
    }

    // Return driver info including current documents and reupload reason
    res.status(200).json({
      success: true,
      driver: {
        id: user._id,
        name: user.name,
        email: user.email,
        reuploadReason: user.driver_profile?.reupload_reason || '',
        documents: user.driver_profile?.documents || {},
        vehicle: user.driver_profile?.vehicle || {},
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUBLIC: Submit Reupload Documents ────────────────────────────────────────
exports.submitReuploadDocuments = async (req, res) => {
  try {
    const { token } = req.params;

    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      reuploadToken: hashedToken,
      reuploadExpires: { $gt: Date.now() },
      role: 'driver',
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reupload link is invalid or has expired',
      });
    }

    // Process uploaded files
    const documents = { ...user.driver_profile.documents };

    if (req.files) {
      if (req.files.license && req.files.license[0]) {
        documents.license = `/uploads/documents/${req.files.license[0].filename}`;
      }
      if (req.files.registration && req.files.registration[0]) {
        documents.registration = `/uploads/documents/${req.files.registration[0].filename}`;
      }
      if (req.files.insurance && req.files.insurance[0]) {
        documents.insurance = `/uploads/documents/${req.files.insurance[0].filename}`;
      }
    }

    // Check if at least one document was uploaded
    const hasNewDocuments = req.files && (
      req.files.license || req.files.registration || req.files.insurance
    );

    if (!hasNewDocuments) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one document',
      });
    }

    // Update driver profile
    user.driver_profile.documents = documents;
    user.driver_profile.account_status = 'pending';
    user.driver_profile.reupload_reason = '';

    // Clear reupload token
    user.reuploadToken = undefined;
    user.reuploadExpires = undefined;

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Documents uploaded successfully. Your application is now pending review.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

