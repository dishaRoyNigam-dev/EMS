import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Settings from '../models/Settings.js';
import Holiday from '../models/Holiday.js';

const seed = async () => {
  await connectDB();

  // ============ ADMIN ============
  let adminUser = await User.findOne({ email: 'admin@ems.com' });
  if (!adminUser) {
    adminUser = await User.create({
      email: 'admin@ems.com',
      password: 'Admin@123',
      role: 'admin',
    });
    await Employee.create({
      userId: adminUser._id,
      employeeId: 'EMP001',
      firstName: 'System',
      lastName: 'Admin',
      email: 'admin@ems.com',
      designation: 'Administrator',
    });
    console.log('✅ Admin seeded');
  } else {
    console.log('⚠️  Admin exists — skipping');
  }

  // ============ DEPARTMENTS ============
  const deptNames = ['Engineering', 'Design', 'Sales', 'HR'];
  for (const name of deptNames) {
    const exists = await Department.findOne({ name });
    if (!exists) {
      await Department.create({ name, description: `${name} department` });
      console.log(`✅ Department: ${name}`);
    }
  }
  const engDept = await Department.findOne({ name: 'Engineering' });

  // ============ TEAM LEAD ============
  const leadExists = await User.findOne({ email: 'lead@ems.com' });
  if (!leadExists) {
    const leadUser = await User.create({
      email: 'lead@ems.com',
      password: 'Lead@123',
      role: 'team_lead',
    });
    await Employee.create({
      userId: leadUser._id,
      employeeId: 'EMP002',
      firstName: 'Team',
      lastName: 'Lead',
      email: 'lead@ems.com',
      designation: 'Engineering Lead',
      departmentId: engDept?._id,
      employmentType: 'full-time',
    });
    console.log('✅ Team Lead seeded');
  }

  // ============ EMPLOYEE ============
  const empExists = await User.findOne({ email: 'emp@ems.com' });
  if (!empExists) {
    const empUser = await User.create({
      email: 'emp@ems.com',
      password: 'Emp@123',
      role: 'employee',
    });
    await Employee.create({
      userId: empUser._id,
      employeeId: 'EMP003',
      firstName: 'John',
      lastName: 'Doe',
      email: 'emp@ems.com',
      designation: 'Software Engineer',
      departmentId: engDept?._id,
      employmentType: 'full-time',
      salary: { basic: 50000, hra: 10000, allowances: 5000, deductions: 2000 },
    });
    console.log('✅ Sample Employee seeded');
  }

  // ============ LEAVE BALANCES ============
  const year = new Date().getFullYear();
  const allEmps = await Employee.find({});
  for (const e of allEmps) {
    const exists = await LeaveBalance.findOne({ employeeId: e._id, year });
    if (!exists) {
      await LeaveBalance.create({ employeeId: e._id, year });
      console.log(`✅ Leave balance: ${e.firstName} ${e.lastName}`);
    }
  }

  // ============ SETTINGS ============  ← MUST BE BEFORE DISCONNECT
  const settingsExists = await Settings.findOne();
  if (!settingsExists) {
    await Settings.create({
      companyName: 'EMS Corp',
      workStartTime: '09:00',
      workEndTime: '18:00',
      workingDays: [1, 2, 3, 4, 5],
      leavePolicy: { casual: 12, sick: 10, earned: 15 },
    });
    console.log('✅ Settings seeded');
  } else {
    console.log('⚠️  Settings exist — skipping');
  }

  // ============ HOLIDAYS ============  ← MUST BE BEFORE DISCONNECT
  const holidays = [
    { name: 'New Year', date: new Date(year, 0, 1), description: 'New Year day' },
    { name: 'Republic Day', date: new Date(year, 0, 26), description: 'Indian Republic Day' },
    { name: 'Independence Day', date: new Date(year, 7, 15), description: 'Indian Independence Day' },
    { name: 'Diwali', date: new Date(year, 10, 1), description: 'Festival of lights' },
    { name: 'Christmas', date: new Date(year, 11, 25), description: 'Christmas Day' },
  ];

  for (const h of holidays) {
    const exists = await Holiday.findOne({ name: h.name, date: h.date });
    if (!exists) {
      await Holiday.create(h);
      console.log(`✅ Holiday: ${h.name}`);
    }
  }

  console.log('\n📋 Demo Accounts:');
  console.log('   Admin:      admin@ems.com / Admin@123');
  console.log('   Team Lead:  lead@ems.com  / Lead@123');
  console.log('   Employee:   emp@ems.com   / Emp@123');

  // ============ DISCONNECT AT THE END ============  ← ONLY HERE
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});