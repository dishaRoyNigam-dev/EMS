import Holiday from '../models/Holiday.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { parseDateOnly } from '../utils/dates.js';

// Holidays are calendar dates → stored at UTC midnight so they never shift with server timezone
export const listHolidays = catchAsync(async (req, res) => {
  const year = req.query.year || new Date().getFullYear();
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const items = await Holiday.find({ date: { $gte: from, $lte: to } }).sort({ date: 1 });
  res.json({ success: true, data: items, year });
});

export const createHoliday = catchAsync(async (req, res) => {
  const { name, date, description } = req.body;
  const holiday = await Holiday.create({ name, date: parseDateOnly(date), description });
  res.status(201).json({ success: true, data: holiday });
});

export const updateHoliday = catchAsync(async (req, res) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) throw new ApiError(404, 'Holiday not found');
  const { name, date, description } = req.body;
  if (name !== undefined) holiday.name = name;
  if (date !== undefined) holiday.date = parseDateOnly(date);
  if (description !== undefined) holiday.description = description;
  await holiday.save();
  res.json({ success: true, data: holiday });
});

export const deleteHoliday = catchAsync(async (req, res) => {
  const holiday = await Holiday.findByIdAndDelete(req.params.id);
  if (!holiday) throw new ApiError(404, 'Holiday not found');
  res.json({ success: true, message: 'Deleted' });
});
