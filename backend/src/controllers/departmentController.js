import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { escapeRegex } from '../utils/dates.js';

const assertManager = async (id) => {
  if (id && !(await Employee.exists({ _id: id }))) throw new ApiError(400, 'Manager not found');
};

// case-insensitive uniqueness ("hr" vs "HR")
const findDuplicate = (name, excludeId = null) =>
  Department.findOne({
    name: { $regex: `^${escapeRegex(name.trim())}$`, $options: 'i' },
    ...(excludeId && { _id: { $ne: excludeId } }),
  });

export const listDepartments = catchAsync(async (req, res) => {
  const [departments, counts] = await Promise.all([
    Department.find().populate('managerId', 'firstName lastName employeeId').sort({ name: 1 }),
    Employee.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$departmentId', count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.filter((c) => c._id).map((c) => [String(c._id), c.count]));

  res.json({
    success: true,
    data: departments.map((d) => ({ ...d.toObject(), employeeCount: countMap.get(String(d._id)) || 0 })),
  });
});

export const getDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id).populate('managerId', 'firstName lastName employeeId');
  if (!dept) throw new ApiError(404, 'Department not found');
  res.json({ success: true, data: dept });
});

export const createDepartment = catchAsync(async (req, res) => {
  const { name, description, managerId } = req.body;
  if (await findDuplicate(name)) throw new ApiError(409, 'Department name already exists');
  await assertManager(managerId);
  const dept = await Department.create({ name, description, managerId: managerId || undefined });
  res.status(201).json({ success: true, data: dept });
});

export const updateDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');

  const { name, description, managerId, isActive } = req.body;
  if (name !== undefined && name !== dept.name) {
    if (await findDuplicate(name, dept._id)) throw new ApiError(409, 'Department name already exists');
    dept.name = name;
  }
  if (description !== undefined) dept.description = description;
  if (isActive !== undefined) dept.isActive = isActive;
  if (managerId !== undefined) {
    await assertManager(managerId);
    dept.managerId = managerId || undefined;
  }
  await dept.save();
  res.json({ success: true, data: dept });
});

export const deleteDepartment = catchAsync(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');

  const empCount = await Employee.countDocuments({ departmentId: dept._id });
  if (empCount > 0) {
    throw new ApiError(400, `Cannot delete: ${empCount} employee(s) in this department. Reassign them first.`);
  }
  await dept.deleteOne();
  res.json({ success: true, message: 'Department deleted' });
});
