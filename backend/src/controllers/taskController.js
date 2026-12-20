import fs from 'fs';
import path from 'path';
import Task from '../models/Task.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { TASK_UPLOAD_DIR, removeFiles } from '../middlewares/upload.js';
import {
  ROLES,
  sid,
  canAssignTask,
  canReviewTask,
  canViewTask,
  canManageTask,
  taskPermissions,
} from '../utils/permissions.js';
import { getTeamMemberIds, taskScopeFilter } from '../utils/scopeHelper.js';
import { sendTaskAssigned, sendTaskSubmitted, sendTaskReviewed } from '../services/emailService.js';

const MAX_ATTACHMENTS_PER_TASK = 20;

const populateTask = (query) =>
  query
    .populate('assignedTo', 'firstName lastName employeeId email designation teamLeadId')
    .populate('assignedBy', 'firstName lastName employeeId designation')
    .populate('review.reviewedBy', 'firstName lastName')
    .populate('comments.author', 'firstName lastName')
    .populate('departmentId', 'name');

/** Plain JSON + what *this* user may do with it (UI renders buttons from `permissions`). */
const serialize = (task, actor) => {
  const json = task.toJSON();
  const assigneeLead = task.assignedTo?.teamLeadId ?? null;
  return { ...json, permissions: taskPermissions(actor, task, assigneeLead) };
};

const loadTask = async (id) => {
  const task = await populateTask(Task.findById(id));
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
};

const assertCanView = (req, task) => {
  if (!canViewTask(req.actor, task, task.assignedTo?.teamLeadId)) {
    throw new ApiError(403, 'Not authorized to access this task');
  }
};

const futureDate = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime()) || d <= new Date()) throw new ApiError(400, 'Deadline must be a future date');
  return d;
};

const assertCanAssign = (actor, assignee) => {
  if (assignee.status !== 'active') throw new ApiError(400, 'Cannot assign tasks to an inactive employee');
  if (!canAssignTask(actor, assignee)) {
    throw new ApiError(
      403,
      actor.role === ROLES.TEAM_LEAD
        ? 'You can only assign tasks to your own team members or yourself'
        : 'You are not allowed to assign tasks'
    );
  }
};

// POST /api/tasks
export const createTask = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const { title, description, assignedTo, priority, deadline, estimatedHours } = req.body;

  const assignee = await Employee.findById(assignedTo);
  if (!assignee) throw new ApiError(404, 'Assignee not found');
  assertCanAssign(req.actor, assignee);
  const dl = futureDate(deadline);

  const selfAssigned = sid(assignee._id) === sid(me._id);
  const task = await Task.create({
    title,
    description,
    assignedTo: assignee._id,
    assignedBy: me._id,
    departmentId: assignee.departmentId,
    priority,
    deadline: dl,
    estimatedHours,
    selfAssigned,
    autoApprove: selfAssigned && req.actor.role === ROLES.ADMIN, // owner has no reviewer
  });

  if (!selfAssigned) sendTaskAssigned(assignee.email, assignee.firstName, task).catch(() => {});

  res.status(201).json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

// GET /api/tasks (admin: all; team lead: own team + tasks they created)
export const listTasks = catchAsync(async (req, res) => {
  const { page, limit, status, priority, assignedTo, overdue } = req.query;
  const and = [await taskScopeFilter(req.actor)];

  if (status) and.push({ status });
  if (priority) and.push({ priority });
  if (assignedTo) and.push({ assignedTo });
  if (overdue === 'true') {
    and.push({ deadline: { $lt: new Date() }, status: { $nin: ['approved', 'cancelled'] } });
  }
  const query = { $and: and };

  const [items, total] = await Promise.all([
    populateTask(
      Task.find(query)
        .sort({ deadline: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
    ),
    Task.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: items.map((t) => serialize(t, req.actor)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/tasks/my
export const myTasks = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const tasks = await populateTask(
    Task.find({ assignedTo: me._id }).sort({ deadline: 1, createdAt: -1 }).limit(500)
  );
  res.json({ success: true, data: tasks.map((t) => serialize(t, req.actor)) });
});

// GET /api/tasks/team (team lead: tasks of direct reports)
export const teamTasks = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const ids = await getTeamMemberIds(me._id);
  const tasks = await populateTask(
    Task.find({ assignedTo: { $in: ids } }).sort({ deadline: 1, createdAt: -1 }).limit(500)
  );
  res.json({ success: true, data: tasks.map((t) => serialize(t, req.actor)) });
});

// GET /api/tasks/:id
export const getTask = catchAsync(async (req, res) => {
  const task = await loadTask(req.params.id);
  assertCanView(req, task);
  res.json({ success: true, data: serialize(task, req.actor) });
});

// PUT /api/tasks/:id
export const updateTask = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  if (!canManageTask(req.actor, task)) {
    throw task.status === 'approved' || task.status === 'cancelled'
      ? new ApiError(400, 'Cannot edit a completed/cancelled task')
      : new ApiError(403, 'Only the task creator or an admin can edit this task');
  }
  if (task.status === 'submitted') {
    throw new ApiError(400, 'Review the submission before editing this task');
  }

  const { title, description, priority, deadline, estimatedHours, assignedTo } = req.body;
  if (title) task.title = title;
  if (description) task.description = description;
  if (priority) task.priority = priority;
  if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;

  if (deadline) {
    const dl = futureDate(deadline);
    if (dl.getTime() !== task.deadline.getTime()) {
      task.deadline = dl;
      task.notifiedDueSoon = false; // allow reminders for the new deadline
      task.notifiedOverdue = false;
    }
  }

  if (assignedTo && assignedTo !== sid(task.assignedTo)) {
    if (task.status !== 'pending') throw new ApiError(400, 'Only tasks that have not started can be reassigned');
    const newAssignee = await Employee.findById(assignedTo);
    if (!newAssignee) throw new ApiError(404, 'New assignee not found');
    assertCanAssign(req.actor, newAssignee); // same rules as assigning

    task.assignedTo = newAssignee._id;
    task.departmentId = newAssignee.departmentId;
    task.selfAssigned = sid(newAssignee._id) === sid(task.assignedBy);
    task.autoApprove = task.selfAssigned && req.actor.role === ROLES.ADMIN;
    sendTaskAssigned(newAssignee.email, newAssignee.firstName, task).catch(() => {});
  }

  await task.save();
  res.json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

// PATCH /api/tasks/:id/status — assignee only
export const updateStatus = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const { status, note, actualHours } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (sid(task.assignedTo) !== sid(me._id)) throw new ApiError(403, 'Only the assignee can update status');

  const validTransitions = {
    pending: ['in-progress'],
    'in-progress': ['submitted'],
    rejected: ['in-progress'],
  };
  if (!validTransitions[task.status]?.includes(status)) {
    throw new ApiError(400, `Cannot transition from ${task.status} to ${status}`);
  }

  task.status = status;

  if (status === 'submitted') {
    // keep any files uploaded before submitting
    task.submission = {
      note: note || '',
      submittedAt: new Date(),
      attachments: task.submission?.attachments || [],
    };
    if (actualHours !== undefined) task.actualHours = actualHours;

    if (task.autoApprove) {
      // Admin's own task: nobody above → auto-approve
      task.status = 'approved';
      task.completedAt = new Date();
      task.review = { reviewedBy: me._id, reviewedAt: new Date(), note: 'Auto-approved (self-assigned by admin)' };
    }
  }

  await task.save();

  if (status === 'submitted' && !task.autoApprove) {
    const approver = await Employee.findById(task.assignedBy).select('email firstName');
    // Team lead's own task is reviewed by an admin; assigner (lead) can't review it
    if (approver && sid(task.assignedBy) !== sid(me._id)) {
      sendTaskSubmitted(approver.email, approver.firstName, task, me.firstName).catch(() => {});
    } else {
      const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).distinct('_id');
      const adminEmps = await Employee.find({ userId: { $in: admins } }).select('email firstName');
      adminEmps.forEach((a) => sendTaskSubmitted(a.email, a.firstName, task, me.firstName).catch(() => {}));
    }
  }

  res.json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

// PATCH /api/tasks/:id/review
export const reviewTask = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const { action, note, rating } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  if (task.autoApprove) throw new ApiError(400, 'This task is auto-approved and needs no review');
  if (!canReviewTask(req.actor, task)) {
    throw new ApiError(
      403,
      sid(task.assignedTo) === sid(me._id)
        ? 'You cannot review a task assigned to yourself — an admin must do it'
        : 'Only the person who assigned this task (or an admin) can review it'
    );
  }
  if (task.status !== 'submitted') throw new ApiError(400, 'Task must be in submitted state to review');
  if (action === 'reject' && !note?.trim()) throw new ApiError(400, 'Rejection note required');

  task.status = action === 'approve' ? 'approved' : 'rejected';
  task.review = {
    reviewedBy: me._id,
    reviewedAt: new Date(),
    note: note || '',
    rating: action === 'approve' ? rating : undefined,
  };
  task.completedAt = action === 'approve' ? new Date() : undefined;
  await task.save();

  const assignee = await Employee.findById(task.assignedTo).select('email firstName');
  if (assignee) sendTaskReviewed(assignee.email, assignee.firstName, task, action, note).catch(() => {});

  res.json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

// PATCH /api/tasks/:id/cancel
export const cancelTask = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  if (task.status === 'approved') throw new ApiError(400, 'Cannot cancel an approved task');
  if (task.status === 'cancelled') throw new ApiError(400, 'Task is already cancelled');
  if (!canManageTask(req.actor, task)) throw new ApiError(403, 'Not authorized to cancel this task');

  task.status = 'cancelled';
  await task.save();
  res.json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

// DELETE /api/tasks/:id (admin)
export const deleteTask = catchAsync(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  await removeFiles([...(task.attachments || []), ...(task.submission?.attachments || [])].map((a) => a.storedName));
  res.json({ success: true, message: 'Task deleted' });
});

// POST /api/tasks/:id/comments
export const addComment = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const task = await loadTask(req.params.id);
  assertCanView(req, task);

  await Task.updateOne({ _id: task._id }, { $push: { comments: { author: me._id, text: req.body.text } } });
  res.json({ success: true, data: serialize(await loadTask(task._id), req.actor) });
});

/**
 * Runs BEFORE multer: authorise first so rejected callers never write files to disk.
 */
export const authorizeUpload = catchAsync(async (req, res, next) => {
  const me = needEmployee(req);
  const task = await Task.findById(req.params.id).select('assignedTo status submission');
  if (!task) throw new ApiError(404, 'Task not found');
  if (sid(task.assignedTo) !== sid(me._id)) throw new ApiError(403, 'Only the assignee can upload files');
  if (!['pending', 'in-progress', 'rejected'].includes(task.status)) {
    throw new ApiError(400, `Files cannot be added while the task is ${task.status}`);
  }
  if ((task.submission?.attachments?.length || 0) >= MAX_ATTACHMENTS_PER_TASK) {
    throw new ApiError(400, `A task can hold at most ${MAX_ATTACHMENTS_PER_TASK} files`);
  }
  next();
});

// POST /api/tasks/:id/attachments
export const addAttachments = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const names = (req.files || []).map((f) => f.filename);
  try {
    if (!req.files?.length) throw new ApiError(400, 'No files uploaded');

    const files = req.files.map((f) => ({
      name: f.originalname,
      storedName: f.filename,
      url: `/tasks/${req.params.id}/attachments/${f.filename}`,
      size: f.size,
      uploadedBy: me._id,
    }));
    const r = await Task.updateOne(
      { _id: req.params.id, assignedTo: me._id },
      { $push: { 'submission.attachments': { $each: files } } }
    );
    if (!r.matchedCount) throw new ApiError(404, 'Task not found');
  } catch (err) {
    await removeFiles(names); // don't leave orphans
    throw err;
  }
  res.json({ success: true, data: serialize(await loadTask(req.params.id), req.actor) });
});

// GET /api/tasks/:id/attachments/:filename — authenticated download
export const downloadAttachment = catchAsync(async (req, res) => {
  const task = await loadTask(req.params.id);
  assertCanView(req, task);

  const all = [...(task.attachments || []), ...(task.submission?.attachments || [])];
  const file = all.find((a) => a.storedName === req.params.filename);
  if (!file) throw new ApiError(404, 'File not found');

  const full = path.join(TASK_UPLOAD_DIR, file.storedName);
  if (!fs.existsSync(full)) throw new ApiError(404, 'File is no longer available');
  res.download(full, file.name);
});
