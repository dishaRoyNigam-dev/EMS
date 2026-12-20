import { z } from 'zod';
import { objectId, dateOnly, isoDateTime, pagination } from './common.js';

const status = z.enum(['present', 'absent', 'half-day', 'leave', 'holiday', 'wfh']);

export const checkInSchema = z.object({
  body: z.object({ note: z.string().trim().max(500).optional() }),
});

export const manualMarkSchema = z.object({
  body: z.object({
    employeeId: objectId('employee id'),
    date: dateOnly,
    checkIn: isoDateTime.optional(),
    checkOut: isoDateTime.optional(),
    status: status.default('present'),
    note: z.string().trim().max(500).optional(),
  }),
});

export const updateAttendanceSchema = z.object({
  params: z.object({ id: objectId('attendance id') }),
  body: z.object({
    checkIn: isoDateTime.nullable().optional(),
    checkOut: isoDateTime.nullable().optional(),
    status: status.optional(),
    note: z.string().trim().max(500).optional(),
  }),
});

export const listAttendanceSchema = z.object({
  query: z.object({
    ...pagination,
    employeeId: objectId('employee id').optional(),
    from: dateOnly.optional(),
    to: dateOnly.optional(),
    status: status.optional(),
  }),
});

export const myAttendanceSchema = z.object({
  query: z.object({
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: objectId() }) });
