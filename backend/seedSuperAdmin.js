/**
 * Seed Script — Create the first super_admin account.
 *
 * Usage:
 *   node backend/seedSuperAdmin.js
 *
 * Requires MONGO_URI and JWT_SECRET in backend/.env
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('ERROR: MONGO_URI is not defined in .env');
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const User = require('./models/User');

  const email = 'superadmin@executiveride.com';
  const existing = await User.findOne({ email });

  if (existing) {
    console.log('super_admin already exists — skipping seed.');
    await mongoose.disconnect();
    return;
  }

  await User.create({
    name: 'Super Admin',
    email,
    password: 'SuperAdmin@123',
    phone: '+91-9999999999',
    role: 'super_admin',
  });

  console.log('✔ super_admin account created!');
  console.log('  Email   : superadmin@executiveride.com');
  console.log('  Password: SuperAdmin@123');
  console.log('  ⚠ Change this password immediately after first login.');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
