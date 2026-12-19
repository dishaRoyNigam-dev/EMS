import Holiday from '../models/Holiday.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

export const listHolidays = catchAsync(async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const from = new Date(year, 0, 1);
  const to = new Date(year, 11, 31, 23, 59, 59);
  const items = await Holiday.find({ date: { $gte: from, $lte: to } }).sort({ date: 1 });
  res.json({ success: true, data: items, year });
});

export const createHoliday = catchAsync(async (req, res) => {
  const { name, date, description } = req.body;
  const holiday = await Holiday.create({ name, date: new Date(date), description });
  res.status(201).json({ success: true, data: holiday });
});

export const updateHoliday = catchAsync(async (req, res) => {
  const data = { ...req.body };
  if (data.date) data.date = new Date(data.date);
  const holiday = await Holiday.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!holiday) throw new ApiError(404, 'Holiday not found');
  res.json({ success: true, data: holiday });
});

export const deleteHoliday = catchAsync(async (req, res) => {
  const holiday = await Holiday.findByIdAndDelete(req.params.id);
  if (!holiday) throw new ApiError(404, 'Holiday not found');
  res.json({ success: true, message: 'Deleted' });
});