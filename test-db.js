
const mongoose = require('mongoose');
require('dotenv').config({ path: './backend/.env' });
const User = require('./backend/models/User');
const Ride = require('./backend/models/Ride');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');
  const rides = await Ride.find().sort({ createdAt: -1 }).limit(5);
  console.log('Latest rides:', rides);
  const users = await User.find().limit(5);
  console.log('Sample users:', users.map(u => ({ email: u.email, role: u.role, active_ride: u.active_ride })));
  process.exit(0);
}
run();

