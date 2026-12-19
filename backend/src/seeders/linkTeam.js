import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Employee from '../models/Employee.js';

const run = async () => {
  await connectDB();

  const lead = await Employee.findOne({ email: 'lead@ems.com' });
  const emp = await Employee.findOne({ email: 'emp@ems.com' });

  if (!lead || !emp) {
    console.log('❌ Missing lead/emp — run npm run seed first');
    await mongoose.disconnect();
    return;
  }

  emp.teamLeadId = lead._id;
  await emp.save();
  console.log(`✅ ${emp.firstName} ${emp.lastName} assigned to Team Lead`);

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('❌ Failed:', err.message);
  process.exit(1);
});