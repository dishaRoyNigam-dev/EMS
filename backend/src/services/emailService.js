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

const send = async ({ to, subject, html }) => {
  if (!isConfigured) {
    console.log(`📧 [email skipped — SMTP not configured] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.SMTP.from, to, subject, html });
  } catch (err) {
    console.error('📧 Email send failed:', err.message);
  }
};

export const sendTaskAssigned = (toEmail, assigneeName, task) =>
  send({
    to: toEmail,
    subject: `New task assigned: ${task.title}`,
    html: `<p>Hi ${assigneeName},</p>
           <p>A new task has been assigned to you:</p>
           <h3>${task.title}</h3>
           <p>${task.description}</p>
           <p><strong>Priority:</strong> ${task.priority}</p>
           <p><strong>Deadline:</strong> ${new Date(task.deadline).toLocaleString()}</p>`,
  });

export const sendTaskSubmitted = (toEmail, assignerName, task, submitterName) =>
  send({
    to: toEmail,
    subject: `Task submitted for review: ${task.title}`,
    html: `<p>Hi ${assignerName},</p>
           <p><strong>${submitterName}</strong> has submitted a task for your review:</p>
           <h3>${task.title}</h3>
           <p>${task.submission?.note || ''}</p>`,
  });

export const sendTaskReviewed = (toEmail, assigneeName, task, action, note) =>
  send({
    to: toEmail,
    subject: `Task ${action === 'approve' ? 'approved ✅' : 'rejected ❌'}: ${task.title}`,
    html: `<p>Hi ${assigneeName},</p>
           <p>Your task <strong>${task.title}</strong> was <strong>${action === 'approve' ? 'approved' : 'rejected'}</strong>.</p>
           ${note ? `<p><strong>Note:</strong> ${note}</p>` : ''}`,
  });

export const sendTaskDueSoon = (toEmail, assigneeName, task) =>
  send({
    to: toEmail,
    subject: `⏰ Task due tomorrow: ${task.title}`,
    html: `<p>Hi ${assigneeName},</p>
           <p>Reminder: <strong>${task.title}</strong> is due tomorrow (${new Date(task.deadline).toLocaleString()}).</p>`,
  });

export const sendTaskOverdue = (toEmail, name, task, isAssignee) =>
  send({
    to: toEmail,
    subject: `🚨 Task overdue: ${task.title}`,
    html: `<p>Hi ${name},</p>
           <p><strong>${task.title}</strong> is overdue (deadline was ${new Date(task.deadline).toLocaleString()}).</p>
           ${isAssignee ? '<p>Please update its status.</p>' : ''}`,
  });