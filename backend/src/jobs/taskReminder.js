import cron from 'node-cron';
import Task from '../models/Task.js';
import env from '../config/env.js';
import { sendTaskDueSoon, sendTaskOverdue } from '../services/emailService.js';

const OPEN = ['pending', 'in-progress', 'rejected'];
let job = null;

export const runTaskReminders = async () => {
  const now = new Date();

  const tomorrowStart = new Date(now);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  tomorrowStart.setHours(0, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrowStart);
  tomorrowEnd.setHours(23, 59, 59, 999);

  // atomically "claim" each task (flag flips false→true) so two instances never double-send
  const dueSoon = await Task.find({
    status: { $in: OPEN },
    deadline: { $gte: tomorrowStart, $lte: tomorrowEnd },
    notifiedDueSoon: false,
  }).populate('assignedTo', 'email firstName');

  let dueCount = 0;
  for (const t of dueSoon) {
    const claimed = await Task.updateOne({ _id: t._id, notifiedDueSoon: false }, { notifiedDueSoon: true });
    if (!claimed.modifiedCount) continue;
    dueCount++;
    if (t.assignedTo?.email) sendTaskDueSoon(t.assignedTo.email, t.assignedTo.firstName, t).catch(() => {});
  }

  const overdue = await Task.find({
    status: { $in: [...OPEN, 'submitted'] },
    deadline: { $lt: now },
    notifiedOverdue: false,
  })
    .populate('assignedTo', 'email firstName')
    .populate('assignedBy', 'email firstName');

  let overdueCount = 0;
  for (const t of overdue) {
    const claimed = await Task.updateOne({ _id: t._id, notifiedOverdue: false }, { notifiedOverdue: true });
    if (!claimed.modifiedCount) continue;
    overdueCount++;
    if (t.assignedTo?.email && t.status !== 'submitted') {
      sendTaskOverdue(t.assignedTo.email, t.assignedTo.firstName, t, true).catch(() => {});
    }
    if (t.assignedBy?.email) sendTaskOverdue(t.assignedBy.email, t.assignedBy.firstName, t, false).catch(() => {});
  }

  return { dueSoon: dueCount, overdue: overdueCount };
};

export const startTaskReminders = () => {
  if (job) return;
  // Daily 09:00 in the business timezone
  job = cron.schedule(
    '0 9 * * *',
    async () => {
      try {
        const r = await runTaskReminders();
        console.log(`Task reminders done: ${r.dueSoon} due-soon, ${r.overdue} overdue`);
      } catch (err) {
        console.error('Task reminder cron failed:', err.message);
      }
    },
    { timezone: env.APP_TIMEZONE }
  );
  console.log('Task reminders scheduled (09:00 daily)');
};

export const stopTaskReminders = () => {
  job?.stop();
  job = null;
};
