import { z } from 'zod';
import { objectId, nullableObjectId, isoDateTime } from './common.js';

const nullableDate = z
  .union([isoDateTime, z.literal(''), z.null()])
  .transform((v) => (v ? v : null));

export const createAnnouncementSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(150),
    content: z.string().trim().min(3).max(2000),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    targetDepartment: nullableObjectId('department').optional(),
    expiresAt: nullableDate.optional(),
  }),
});

export const updateAnnouncementSchema = z.object({
  params: z.object({ id: objectId() }),
  body: z.object({
    title: z.string().trim().min(3).max(150).optional(),
    content: z.string().trim().min(3).max(2000).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    targetDepartment: nullableObjectId('department').optional(),
    expiresAt: nullableDate.optional(),
  }),
});
