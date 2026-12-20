import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Session from '../models/Session.js';

// Usage: ADMIN_EMAIL=admin@ems.com NEW_ADMIN_PASSWORD='S0meStrong#Pass' npm run reset-admin
const email = (process.env.ADMIN_EMAIL || 'admin@ems.com').toLowerCase();
const newPassword = process.env.NEW_ADMIN_PASSWORD;

const run = async () => {
  if (!newPassword || newPassword.length < 8) {
    throw new Error('Set NEW_ADMIN_PASSWORD (min 8 chars)');
  }
  await connectDB();
  const user = await User.findOne({ email, role: 'admin' }).select('+password');
  if (!user) throw new Error(`No admin found with email ${email}`);

  user.password = newPassword;
  user.isActive = true;
  await user.save();
  await Session.deleteMany({ userId: user._id });
  console.log(`Password reset for ${email}. All sessions were signed out.`);
  await disconnectDB();
};

run().catch(async (err) => {
  console.error('Reset failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
