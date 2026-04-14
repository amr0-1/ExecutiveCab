
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const drivers = await User.find({ role: 'driver' });
  console.log('Drivers found:', drivers.length);
  drivers.forEach(d => console.log('- ', d.email, 'status:', d.driver_profile?.account_status, 'online:', d.driver_profile?.is_online));
  process.exit(0);
}
run();

