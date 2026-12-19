import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import {
  sendTaskAssigned,
  sendTaskSubmitted,
  sendTaskReviewed,
} from '../services/emailService.js';

const getMyEmployee = async (userId) => {
  const emp = await Employee.findOne({ userId });
  if (!emp) throw new ApiError(404, 'Employee profile not found');
  return emp;
};

// Check if assigner can assign to assignee
const canAssign = async (assignerUser, assigneeEmp) => {
  if (assignerUser.role === 'admin') return true;
  if (assignerUser.role === 'team_lead') {
    const assignerEmp = await Employee.findOne({ userId: assignerUser._id });
    return assigneeEmp.teamLeadId?.toString() === assignerEmp?._id.toString();
  }
  return false;
};

const populateTask = (query) =>
  query
    .populate('assignedTo', 'firstName lastName employeeId email designation')
    .populate('assignedBy', 'firstName lastName employeeId designation')
    .populate('review.reviewedBy', 'firstName lastName')
    .populate('comments.author', 'firstName lastName')
    .populate('departmentId', 'name');

// POST /api/tasks — create + assign
export const createTask = catchAsync(async (req, res) => {
  const { title, description, assignedTo, priority, deadline, estimatedHours } = req.body;

  const assignerEmp = await getMyEmployee(req.user._id);
  const assigneeEmp = await Employee.findById(assignedTo);
  if (!assigneeEmp) throw new ApiError(404, 'Assignee not found');

  const allowed = await canAssign(req.user, assigneeEmp);
  if (!allowed) {
    throw new ApiError(403, 'You can only assign tasks to your team members');
  }

  const dl = new Date(deadline);
  if (isNaN(dl) || dl < new Date()) {
    throw new ApiError(400, 'Deadline must be a future date');
  }

  const task = await Task.create({
    title,
    description,
    assignedTo: assigneeEmp._id,
    assignedBy: assignerEmp._id,
    departmentId: assigneeEmp.departmentId,
    priority,
    deadline: dl,
    estimatedHours,
  });

  // Non-blocking email
  sendTaskAssigned(assigneeEmp.email, assigneeEmp.firstName, task).catch(() => {});

  const populated = await populateTask(Task.findById(task._id));
  res.status(201).json({ success: true, data: populated });
});

// GET /api/tasks — admin/team_lead list
export const listTasks = catchAsync(async (req, res) => {
  const { page, limit, status, priority, assignedTo, overdue } = req.query;
  const query = {};

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (assignedTo) query.assignedTo = assignedTo;

  if (overdue === 'true') {
    query.deadline = { $lt: new Date() };
    query.status = query.status || { $nin: ['approved', 'cancelled'] };
  }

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
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/tasks/my — tasks assigned to me
export const myTasks = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const tasks = await populateTask(
    Task.find({ assignedTo: emp._id }).sort({ deadline: 1, createdAt: -1 })
  );
  res.json({ success: true, data: tasks });
});

// GET /api/tasks/team — team lead view of own team tasks
export const teamTasks = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const teamMembers = await Employee.find({ teamLeadId: emp._id }).select('_id');
  const ids = teamMembers.map((m) => m._id);

  const tasks = await populateTask(
    Task.find({ assignedTo: { $in: ids } }).sort({ deadline: 1, createdAt: -1 })
  );
  res.json({ success: true, data: tasks });
});

// GET /api/tasks/:id
export const getTask = catchAsync(async (req, res) => {
  const task = await populateTask(Task.findById(req.params.id));
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  const isAssignee = task.assignedTo._id.toString() === emp._id.toString();
  const isAssigner = task.assignedBy._id.toString() === emp._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isAssignee && !isAssigner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view this task');
  }

  res.json({ success: true, data: task });
});

// PUT /api/tasks/:id — edit (assigner/admin only, not when approved)
export const updateTask = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  const isAssigner = task.assignedBy.toString() === emp._id.toString();
  if (!isAssigner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only task creator or admin can edit');
  }

  if (['approved', 'cancelled'].includes(task.status)) {
    throw new ApiError(400, 'Cannot edit a completed/cancelled task');
  }

  const { title, description, priority, deadline, estimatedHours, assignedTo } = req.body;
  if (title) task.title = title;
  if (description) task.description = description;
  if (priority) task.priority = priority;
  if (deadline) task.deadline = new Date(deadline);
  if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;
  if (assignedTo) {
    const newAssignee = await Employee.findById(assignedTo);
    if (!newAssignee) throw new ApiError(404, 'New assignee not found');
    task.assignedTo = newAssignee._id;
  }

  await task.save();
  const populated = await populateTask(Task.findById(task._id));
  res.json({ success: true, data: populated });
});

// PATCH /api/tasks/:id/status — assignee moves pending → in-progress → submitted
export const updateStatus = catchAsync(async (req, res) => {
  const { status, note, actualHours } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  if (task.assignedTo.toString() !== emp._id.toString()) {
    throw new ApiError(403, 'Only assignee can update status');
  }

  // Allowed transitions
  const validTransitions = {
    pending: ['in-progress'],
    'in-progress': ['submitted'],
    rejected: ['in-progress'],
  };

  if (!validTransitions[task.status]?.includes(status)) {
    throw new ApiError(400, `Cannot transition from ${task.status} to ${status}`);
  }

  if (status === 'submitted') {
    task.submission = {
      note: note || '',
      submittedAt: new Date(),
    };
    if (actualHours !== undefined) task.actualHours = actualHours;
  }

  task.status = status;
  await task.save();

  // Email to assigner
  const assigner = await Employee.findById(task.assignedBy).select('email firstName');
  if (assigner && status === 'submitted') {
    sendTaskSubmitted(assigner.email, assigner.firstName, task, emp.firstName).catch(() => {});
  }

  const populated = await populateTask(Task.findById(task._id));
  res.json({ success: true, data: populated });
});

// PATCH /api/tasks/:id/review — assigner approves/rejects
export const reviewTask = catchAsync(async (req, res) => {
  const { action, note, rating } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  const isAssigner = task.assignedBy.toString() === emp._id.toString();
  if (!isAssigner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only task creator or admin can review');
  }

  if (task.status !== 'submitted') {
    throw new ApiError(400, 'Task must be in submitted state to review');
  }

  if (action === 'reject' && !note?.trim()) {
    throw new ApiError(400, 'Rejection note required');
  }

  task.status = action === 'approve' ? 'approved' : 'rejected';
  task.review = {
    reviewedBy: emp._id,
    reviewedAt: new Date(),
    note: note || '',
    rating: action === 'approve' ? rating : undefined,
  };
  if (action === 'approve') task.completedAt = new Date();

  await task.save();

  // Email to assignee
  const assignee = await Employee.findById(task.assignedTo).select('email firstName');
  if (assignee) {
    sendTaskReviewed(assignee.email, assignee.firstName, task, action, note).catch(() => {});
  }

  const populated = await populateTask(Task.findById(task._id));
  res.json({ success: true, data: populated });
});

// PATCH /api/tasks/:id/cancel — assigner/admin cancels
export const cancelTask = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  if (task.assignedBy.toString() !== emp._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  if (task.status === 'approved') {
    throw new ApiError(400, 'Cannot cancel approved task');
  }

  task.status = 'cancelled';
  await task.save();
  res.json({ success: true, data: task });
});

// DELETE /api/tasks/:id — admin only
export const deleteTask = catchAsync(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, message: 'Task deleted' });
});

// POST /api/tasks/:id/comments
export const addComment = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  const isAssignee = task.assignedTo.toString() === emp._id.toString();
  const isAssigner = task.assignedBy.toString() === emp._id.toString();
  if (!isAssignee && !isAssigner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to comment');
  }

  task.comments.push({ author: emp._id, text: req.body.text });
  await task.save();

  const populated = await populateTask(Task.findById(task._id));
  res.json({ success: true, data: populated });
});

// POST /api/tasks/:id/attachments — assignee submits proof files
export const addAttachments = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const emp = await getMyEmployee(req.user._id);
  if (task.assignedTo.toString() !== emp._id.toString()) {
    throw new ApiError(403, 'Only assignee can upload submission attachments');
  }

  if (!req.files?.length) throw new ApiError(400, 'No files uploaded');

  const files = req.files.map((f) => ({
    name: f.originalname,
    url: `/uploads/tasks/${f.filename}`,
    size: f.size,
    uploadedBy: emp._id,
  }));

  // Append to submission attachments (or existing)
  task.submission = task.submission || {};
  task.submission.attachments = [...(task.submission.attachments || []), ...files];
  await task.save();

  const populated = await populateTask(Task.findById(task._id));
  res.json({ success: true, data: populated });
});