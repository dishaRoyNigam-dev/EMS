import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const reset = async () => {
  await connectDB();

  const user = await User.findOne({ email: 'admin@ems.com' }).select('+password');
  if (!user) {
    console.log('❌ No admin user found. Run "npm run seed" first.');
    await mongoose.disconnect();
    return;
  }

  console.log('🔍 Current state:');
  console.log('   email:     ', user.email);
  console.log('   role:      ', user.role);
  console.log('   isActive:  ', user.isActive);
  console.log(
    '   password:  ',
    user.password
      ? `${user.password.slice(0, 10)}... (${user.password.length} chars)`
      : 'undefined / empty'
  );

  const isHashed = user.password?.startsWith('$2');
  console.log('   hashed?    ', isHashed ? '✅ yes' : '❌ NO — this was the bug!');

  user.password = 'Admin@123';
  user.isActive = true;
  user.refreshToken = undefined;
  await user.save();

  const fresh = await User.findOne({ email: 'admin@ems.com' }).select('+password');
  const ok = await fresh.comparePassword('Admin@123');
  console.log('\n✅ Password reset');
  console.log('   New password: Admin@123');
  console.log(
    '   Verification:',
    ok ? '✅ PASS — login will work now' : '❌ FAIL — User.js bug still exists!'
  );

  await mongoose.disconnect();
};

reset().catch((err) => {
  console.error('❌ Reset failed:', err);
  process.exit(1);
});