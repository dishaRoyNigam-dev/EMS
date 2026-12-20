import Announcement from '../models/Announcement.js';
import Department from '../models/Department.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { ROLES } from '../utils/permissions.js';

const populateAnn = (q) => q.populate('targetDepartment', 'name').populate('createdBy', 'firstName lastName');

// GET /api/announcements — admin sees all; others see org-wide + their department's
export const listAnnouncements = catchAsync(async (req, res) => {
  const now = new Date();
  const and = [{ $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }];

  if (req.user.role !== ROLES.ADMIN) {
    and.push({ $or: [{ targetDepartment: null }, { targetDepartment: req.employee?.departmentId ?? null }] });
  }

  const items = await populateAnn(Announcement.find({ $and: and }).sort({ createdAt: -1 }).limit(200));
  res.json({ success: true, data: items });
});

const assertDept = async (id) => {
  if (id && !(await Department.exists({ _id: id }))) throw new ApiError(400, 'Department not found');
};

// POST /api/announcements (admin)
export const createAnnouncement = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const { title, content, priority, targetDepartment, expiresAt } = req.body;
  await assertDept(targetDepartment);

  const ann = await Announcement.create({
    title,
    content,
    priority,
    targetDepartment: targetDepartment || null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    createdBy: me._id,
  });
  res.status(201).json({ success: true, data: await populateAnn(Announcement.findById(ann._id)) });
});

// PUT /api/announcements/:id (admin)
export const updateAnnouncement = catchAsync(async (req, res) => {
  const ann = await Announcement.findById(req.params.id);
  if (!ann) throw new ApiError(404, 'Announcement not found');

  const { title, content, priority, targetDepartment, expiresAt } = req.body;
  if (title !== undefined) ann.title = title;
  if (content !== undefined) ann.content = content;
  if (priority !== undefined) ann.priority = priority;
  if (targetDepartment !== undefined) {
    await assertDept(targetDepartment);
    ann.targetDepartment = targetDepartment || null;
  }
  if (expiresAt !== undefined) ann.expiresAt = expiresAt ? new Date(expiresAt) : null;

  await ann.save();
  res.json({ success: true, data: await populateAnn(Announcement.findById(ann._id)) });
});

// DELETE /api/announcements/:id (admin)
export const deleteAnnouncement = catchAsync(async (req, res) => {
  const ann = await Announcement.findByIdAndDelete(req.params.id);
  if (!ann) throw new ApiError(404, 'Announcement not found');
  res.json({ success: true, message: 'Deleted' });
});
