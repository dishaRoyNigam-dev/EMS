import Announcement from '../models/Announcement.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/announcements — filtered by user's department + not expired
export const listAnnouncements = catchAsync(async (req, res) => {
  const emp = await Employee.findOne({ userId: req.user._id }).select('departmentId');

  const now = new Date();
  const filter = {
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  };
  if (req.user.role === 'employee' && emp?.departmentId) {
    filter.$and = [
      { $or: [{ targetDepartment: null }, { targetDepartment: emp.departmentId }] },
    ];
  }

  const items = await Announcement.find(filter)
    .populate('targetDepartment', 'name')
    .populate('createdBy', 'firstName lastName')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: items });
});

// POST /api/announcements — admin
export const createAnnouncement = catchAsync(async (req, res) => {
  const emp = await Employee.findOne({ userId: req.user._id });
  const { title, content, priority, targetDepartment, expiresAt } = req.body;

  const ann = await Announcement.create({
    title,
    content,
    priority: priority || 'medium',
    targetDepartment: targetDepartment || null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    createdBy: emp._id,
  });
  res.status(201).json({ success: true, data: ann });
});

export const updateAnnouncement = catchAsync(async (req, res) => {
  const ann = await Announcement.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!ann) throw new ApiError(404, 'Announcement not found');
  res.json({ success: true, data: ann });
});

export const deleteAnnouncement = catchAsync(async (req, res) => {
  const ann = await Announcement.findByIdAndDelete(req.params.id);
  if (!ann) throw new ApiError(404, 'Announcement not found');
  res.json({ success: true, message: 'Deleted' });
});