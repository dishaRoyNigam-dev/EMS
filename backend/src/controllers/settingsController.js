import Settings from '../models/Settings.js';
import catchAsync from '../utils/catchAsync.js';

const getOrCreate = async () => {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  return settings;
};

export const getSettings = catchAsync(async (req, res) => {
  const settings = await getOrCreate();
  res.json({ success: true, data: settings });
});

export const updateSettings = catchAsync(async (req, res) => {
  const settings = await getOrCreate();
  Object.assign(settings, req.body);
  await settings.save();
  res.json({ success: true, data: settings });
});