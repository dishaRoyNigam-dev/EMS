import cron from 'node-cron';
import Task from '../models/Task.js';
import Employee from '../models/Employee.js';
import { sendTaskDueSoon, sendTaskOverdue } from '../services/emailService.js';

export const startTaskReminders = () => {
  // Daily at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('⏰ Running task reminders cron...');
    try {
      const now = new Date();

      // Due tomorrow (between now+23h and now+25h)
      const tomorrowStart = new Date(now);
      tomorrowStart.setDate(tomorrowStart.getDate() + 1);
      tomorrowStart.setHours(0, 0, 0, 0);
      const tomorrowEnd = new Date(tomorrowStart);
      tomorrowEnd.setHours(23, 59, 59, 999);

      const dueSoon = await Task.find({
        status: { $in: ['pending', 'in-progress'] },
        deadline: { $gte: tomorrowStart, $lte: tomorrowEnd },
        notifiedDueSoon: false,
      }).populate('assignedTo', 'email firstName');

      for (const t of dueSoon) {
        if (t.assignedTo?.email) {
          sendTaskDueSoon(t.assignedTo.email, t.assignedTo.firstName, t).catch(() => {});
        }
        t.notifiedDueSoon = true;
        await t.save();
      }

      // Overdue (past deadline, not approved/cancelled, not yet notified)
      const overdue = await Task.find({
        status: { $in: ['pending', 'in-progress'] },
        deadline: { $lt: now },
        notifiedOverdue: false,
      })
        .populate('assignedTo', 'email firstName')
        .populate('assignedBy', 'email firstName');

      for (const t of overdue) {
        if (t.assignedTo?.email) {
          sendTaskOverdue(t.assignedTo.email, t.assignedTo.firstName, t, true).catch(() => {});
        }
        if (t.assignedBy?.email) {
          sendTaskOverdue(t.assignedBy.email, t.assignedBy.firstName, t, false).catch(() => {});
        }
        t.notifiedOverdue = true;
        await t.save();
      }

      console.log(`⏰ Reminders done: ${dueSoon.length} due-soon, ${overdue.length} overdue`);
    } catch (err) {
      console.error('❌ Cron failed:', err.message);
    }
  });
  console.log('⏰ Task reminders cron scheduled (9:00 AM daily)');
};