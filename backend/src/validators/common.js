import { z } from 'zod';

export const objectId = (label = 'id') =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, `Invalid ${label}`);

/** '' / null / undefined → null, otherwise a valid ObjectId (lets the UI "clear" a relation). */
export const nullableObjectId = (label = 'id') =>
  z
    .union([objectId(label), z.literal(''), z.null()])
    .transform((v) => (v === '' ? null : v));

export const idParam = z.object({ params: z.object({ id: objectId() }) });

export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

export const isoDateTime = z
  .string()
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date');

export const timeHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM');

// bcrypt only uses the first 72 bytes
export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password too long')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password needs at least one letter and one number');

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};
