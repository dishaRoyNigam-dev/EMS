import { z } from 'zod';
import { objectId, dateOnly } from './common.js';

// Accept either YYYY-MM-DD or a full ISO string from the UI (only the calendar day is kept)
const dayInput = z
  .string()
  .transform((s) => s.slice(0, 10))
  .pipe(dateOnly);

export const createHolidaySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    date: dayInput,
    description: z.string().trim().max(500).optional(),
  }),
});

export const updateHolidaySchema = z.object({
  params: z.object({ id: objectId() }),
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    date: dayInput.optional(),
    description: z.string().trim().max(500).optional(),
  }),
});

export const listHolidaysSchema = z.object({
  query: z.object({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
});

export const idParamSchema = z.object({ params: z.object({ id: objectId() }) });
