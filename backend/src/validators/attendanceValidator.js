import { z } from 'zod';

export const checkInSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});

export const manualMarkSchema = z.object({
  body: z.object({
    employeeId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid employee id'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    checkIn: z.string().optional(),
    checkOut: z.string().optional(),
    status: z
      .enum(['present', 'absent', 'half-day', 'leave', 'holiday', 'wfh'])
      .default('present'),
    note: z.string().max(500).optional(),
  }),
});

export const updateAttendanceSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid attendance id'),
  }),
  body: z.object({
    checkIn: z.string().nullable().optional(),
    checkOut: z.string().nullable().optional(),
    status: z
      .enum(['present', 'absent', 'half-day', 'leave', 'holiday', 'wfh'])
      .optional(),
    note: z.string().max(500).optional(),
  }),
});

export const listAttendanceSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
    employeeId: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    status: z
      .enum(['present', 'absent', 'half-day', 'leave', 'holiday', 'wfh'])
      .optional(),
  }),
});

export const myAttendanceSchema = z.object({
  query: z.object({
    month: z.coerce.number().min(1).max(12).optional(),
    year: z.coerce.number().min(2000).max(2100).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
  }),
});