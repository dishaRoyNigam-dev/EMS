import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

export const listDepartments = catchAsync(async (req, res) => {
  const departments = await Department.find()
    .populate('managerId', 'firstName lastName employeeId')
    .sort({ name: 1 });

  // Count employees per department
  const counts = await Employee.aggregate([
    { $group: { _id: '$departmentId', count: { $sum: 1 } } },
  ]);
  const countMap = counts.reduce((acc, c) => {
    if (c._id) acc[c._id.toString()] = c.count;
    return acc;
  }, {});

  res.json({
    success: true,
    data: departments.map((d) => ({
      ...d.toObject(),
      employeeCount: countMap[d._id.toString()] || 0,
    })),
  });
});

export const getDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id).populate(
    'managerId',
    'firstName lastName employeeId'
  );
  if (!dept) throw new ApiError(404, 'Department not found');
  res.json({ success: true, data: dept });
});

export const createDepartment = catchAsync(async (req, res) => {
  const { name, description, managerId } = req.body;
  const exists = await Department.findOne({ name: name.trim() });
  if (exists) throw new ApiError(409, 'Department name already exists');

  const dept = await Department.create({ name, description, managerId });
  res.status(201).json({ success: true, data: dept });
});

export const updateDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');

  if (req.body.name && req.body.name !== dept.name) {
    const dup = await Department.findOne({ name: req.body.name });
    if (dup) throw new ApiError(409, 'Department name already exists');
  }

  Object.assign(dept, req.body);
  await dept.save();
  res.json({ success: true, data: dept });
});

export const deleteDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');

  const empCount = await Employee.countDocuments({ departmentId: dept._id });
  if (empCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete: ${empCount} employees in this department. Reassign them first.`
    );
  }

  await dept.deleteOne();
  res.json({ success: true, message: 'Department deleted' });
});