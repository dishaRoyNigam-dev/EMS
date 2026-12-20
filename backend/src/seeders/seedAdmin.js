import { connectDB, disconnectDB } from '../config/db.js';
import env from '../config/env.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Holiday from '../models/Holiday.js';
import { getSettings } from '../services/settingsService.js';

/**
 * Production : creates ONLY the first admin (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD required).
 * Development: also creates demo departments, 2 team leads, 4 employees (+1 without a lead)
 *              so every rule in the permission matrix can be tried by hand.
 */
const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@ems.com').toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

const DEMO = [
  // [email, password, role, employeeId, first, last, designation, lead email]
  ['lead@ems.com', 'Lead@1234', 'team_lead', 'EMP002', 'Anita', 'Lead (A)', 'Engineering Lead', null],
  ['lead2@ems.com', 'Lead@1234', 'team_lead', 'EMP003', 'Rahul', 'Lead (B)', 'Design Lead', null],
  ['emp@ems.com', 'Emp@12345', 'employee', 'EMP004', 'John', 'Doe', 'Software Engineer', 'lead@ems.com'],
  ['emp2@ems.com', 'Emp@12345', 'employee', 'EMP005', 'Priya', 'Sharma', 'Software Engineer', 'lead@ems.com'],
  ['emp3@ems.com', 'Emp@12345', 'employee', 'EMP006', 'Meera', 'Nair', 'Designer', 'lead2@ems.com'],
  ['orphan@ems.com', 'Emp@12345', 'employee', 'EMP007', 'Sam', 'NoLead', 'Intern', null],
];

const seed = async () => {
  if (env.IS_PROD && !adminPassword) {
    throw new Error('Set SEED_ADMIN_PASSWORD to seed the first admin in production');
  }
  await connectDB();
  await getSettings(); // creates default settings

  // ---- admin ----
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({ email: adminEmail, password: adminPassword || 'Admin@1234', role: 'admin' });
    await Employee.create({
      userId: admin._id,
      employeeId: 'EMP001',
      firstName: 'System',
      lastName: 'Admin',
      email: adminEmail,
      designation: 'Administrator',
    });
    console.log(`Admin created: ${adminEmail}`);
  } else {
    console.log('Admin exists — skipping');
  }

  if (!env.IS_PROD) {
    const depts = {};
    for (const name of ['Engineering', 'Design', 'Sales', 'HR']) {
      depts[name] = (await Department.findOne({ name })) || (await Department.create({ name, description: `${name} department` }));
    }

    const byEmail = {};
    for (const [email, pw, role, employeeId, firstName, lastName, designation, leadEmail] of DEMO) {
      let u = await User.findOne({ email });
      if (!u) {
        u = await User.create({ email, password: pw, role });
        const lead = leadEmail ? byEmail[leadEmail] : null;
        const emp = await Employee.create({
          userId: u._id,
          employeeId,
          firstName,
          lastName,
          email,
          designation,
          departmentId: (designation.includes('Design') ? depts.Design : depts.Engineering)._id,
          teamLeadId: lead?._id,
          salary: { basic: 50000, hra: 10000, allowances: 5000, deductions: 2000 },
        });
        byEmail[email] = emp;
        console.log(`Created ${role}: ${email}`);
      } else {
        byEmail[email] = await Employee.findOne({ userId: u._id });
      }
    }

    const year = new Date().getFullYear();
    const holidays = [
      ['New Year', 0, 1],
      ['Republic Day', 0, 26],
      ['Independence Day', 7, 15],
      ['Christmas', 11, 25],
    ];
    for (const [name, m, d] of holidays) {
      const date = new Date(Date.UTC(year, m, d)); // calendar date at UTC midnight
      if (!(await Holiday.exists({ name, date }))) await Holiday.create({ name, date });
    }
  }

  // leave balances for everyone, using the policy from Settings
  const { leavePolicy: p } = await getSettings();
  const year = new Date().getFullYear();
  const mk = (n) => ({ total: n, used: 0, remaining: n });
  for (const e of await Employee.find({})) {
    if (!(await LeaveBalance.exists({ employeeId: e._id, year }))) {
      await LeaveBalance.create({ employeeId: e._id, year, casual: mk(p.casual), sick: mk(p.sick), earned: mk(p.earned) });
    }
  }

  if (!env.IS_PROD) {
    console.log('\nDemo accounts');
    console.log('  Admin        admin@ems.com   / Admin@1234');
    console.log('  Team Lead A  lead@ems.com    / Lead@1234   (team: John, Priya)');
    console.log('  Team Lead B  lead2@ems.com   / Lead@1234   (team: Meera)');
    console.log('  Employee     emp@ems.com     / Emp@12345   (Team A)');
    console.log('  No-lead emp  orphan@ems.com  / Emp@12345   (leave goes to Admin)');
  }
  await disconnectDB();
};

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
