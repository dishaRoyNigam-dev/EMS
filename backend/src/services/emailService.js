import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;
const isConfigured = !!(env.SMTP?.host && env.SMTP?.user);

if (isConfigured) {
  transporter = nodemailer.createTransport({
    host: env.SMTP.host,
    port: env.SMTP.port,
    secure: env.SMTP.port === 465,
    auth: { user: env.SMTP.user, pass: env.SMTP.pass },
  });
}

// User-supplied text (task titles, names, notes) goes into HTML → always escape
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtDT = (d) => new Date(d).toLocaleString('en-IN', { timeZone: env.APP_TIMEZONE });
const fmtD = (d) => new Date(d).toLocaleDateString('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });

const send = async ({ to, subject, html }) => {
  if (!isConfigured) {
    if (env.NODE_ENV !== 'test') console.log(`[email skipped — SMTP not configured] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.SMTP.from, to, subject, html });
  } catch (err) {
    console.error('Email send failed:', err.message);
  }
};

export const sendTaskAssigned = (to, name, task) =>
  send({
    to,
    subject: `New task assigned: ${task.title}`,
    html: `<p>Hi ${esc(name)},</p>
           <p>A new task has been assigned to you:</p>
           <h3>${esc(task.title)}</h3>
           <p>${esc(task.description)}</p>
           <p><strong>Priority:</strong> ${esc(task.priority)}</p>
           <p><strong>Deadline:</strong> ${esc(fmtDT(task.deadline))}</p>`,
  });

export const sendTaskSubmitted = (to, name, task, submitterName) =>
  send({
    to,
    subject: `Task submitted for review: ${task.title}`,
    html: `<p>Hi ${esc(name)},</p>
           <p><strong>${esc(submitterName)}</strong> has submitted a task for your review:</p>
           <h3>${esc(task.title)}</h3>
           <p>${esc(task.submission?.note || '')}</p>`,
  });

export const sendTaskReviewed = (to, name, task, action, note) =>
  send({
    to,
    subject: `Task ${action === 'approve' ? 'approved' : 'rejected'}: ${task.title}`,
    html: `<p>Hi ${esc(name)},</p>
           <p>Your task <strong>${esc(task.title)}</strong> was <strong>${action === 'approve' ? 'approved' : 'rejected'}</strong>.</p>
           ${note ? `<p><strong>Note:</strong> ${esc(note)}</p>` : ''}`,
  });

export const sendTaskDueSoon = (to, name, task) =>
  send({
    to,
    subject: `Task due tomorrow: ${task.title}`,
    html: `<p>Hi ${esc(name)},</p>
           <p>Reminder: <strong>${esc(task.title)}</strong> is due tomorrow (${esc(fmtDT(task.deadline))}).</p>`,
  });

export const sendTaskOverdue = (to, name, task, isAssignee) =>
  send({
    to,
    subject: `Task overdue: ${task.title}`,
    html: `<p>Hi ${esc(name)},</p>
           <p><strong>${esc(task.title)}</strong> is overdue (deadline was ${esc(fmtDT(task.deadline))}).</p>
           ${isAssignee ? '<p>Please update its status.</p>' : ''}`,
  });

export const sendLeaveApplied = (to, approverName, applicantName, leave) =>
  send({
    to,
    subject: `Leave request from ${applicantName}`,
    html: `<p>Hi ${esc(approverName)},</p>
           <p><strong>${esc(applicantName)}</strong> requested ${esc(leave.totalDays)} day(s) of ${esc(leave.leaveType)} leave
              (${esc(fmtD(leave.startDate))} – ${esc(fmtD(leave.endDate))}).</p>
           <p><strong>Reason:</strong> ${esc(leave.reason)}</p>
           <p>Please review it in EMS.</p>`,
  });

export const sendLeaveReviewed = (to, name, leave, action, note) =>
  send({
    to,
    subject: `Your leave was ${action === 'approve' ? 'approved' : 'rejected'}`,
    html: `<p>Hi ${esc(name)},</p>
           <p>Your ${esc(leave.leaveType)} leave (${esc(fmtD(leave.startDate))} – ${esc(fmtD(leave.endDate))})
              was <strong>${action === 'approve' ? 'approved' : 'rejected'}</strong>.</p>
           ${note ? `<p><strong>Note:</strong> ${esc(note)}</p>` : ''}`,
  });
