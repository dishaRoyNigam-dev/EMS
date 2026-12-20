import catchAsync from '../utils/catchAsync.js';
import { getSettings } from '../services/settingsService.js';

export const getSettingsHandler = catchAsync(async (req, res) => {
  res.json({ success: true, data: await getSettings() });
});

export const updateSettings = catchAsync(async (req, res) => {
  const settings = await getSettings();
  const { leavePolicy, ...rest } = req.body;
  Object.assign(settings, rest);
  if (leavePolicy) settings.leavePolicy = { ...settings.leavePolicy.toObject(), ...leavePolicy };
  await settings.save();
  res.json({ success: true, data: settings });
});
