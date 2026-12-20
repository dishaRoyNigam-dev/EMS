import { z } from 'zod';
import { timeHHMM } from './common.js';

const days = z.coerce.number().int().min(0).max(365);

export const updateSettingsSchema = z.object({
  body: z.object({
    companyName: z.string().trim().min(1).max(100).optional(),
    workStartTime: timeHHMM.optional(),
    workEndTime: timeHHMM.optional(),
    workingDays: z
      .array(z.coerce.number().int().min(0).max(6))
      .min(1, 'Select at least one working day')
      .transform((a) => [...new Set(a)].sort())
      .optional(),
    leavePolicy: z.object({ casual: days.optional(), sick: days.optional(), earned: days.optional() }).optional(),
  }),
});
