import { z } from 'zod';
import { objectId, isoDateTime, pagination } from './common.js';

const priority = z.enum(['low', 'medium', 'high', 'urgent']);
const taskStatus = z.enum(['pending', 'in-progress', 'submitted', 'approved', 'rejected', 'cancelled']);
const idParams = z.object({ id: objectId('task id') });

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(150),
    description: z.string().trim().min(5).max(2000),
    assignedTo: objectId('employee id'),
    priority: priority.default('medium'),
    deadline: isoDateTime,
    estimatedHours: z.coerce.number().min(0).max(10000).optional(),
  }),
});

export const updateTaskSchema = z.object({
  params: idParams,
  body: z.object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(5).max(2000).optional(),
    priority: priority.optional(),
    deadline: isoDateTime.optional(),
    estimatedHours: z.coerce.number().min(0).max(10000).optional(),
    assignedTo: objectId('employee id').optional(),
  }),
});

export const updateStatusSchema = z.object({
  params: idParams,
  body: z.object({
    status: z.enum(['in-progress', 'submitted']),
    note: z.string().trim().max(1000).optional(),
    actualHours: z.coerce.number().min(0).max(10000).optional(),
  }),
});

export const reviewTaskSchema = z.object({
  params: idParams,
  body: z.object({
    action: z.enum(['approve', 'reject']),
    note: z.string().trim().max(1000).optional(),
    rating: z.coerce.number().int().min(1).max(5).optional(),
  }),
});

export const commentSchema = z.object({
  params: idParams,
  body: z.object({ text: z.string().trim().min(1).max(1000) }),
});

export const listTasksSchema = z.object({
  query: z.object({
    ...pagination,
    status: taskStatus.optional(),
    priority: priority.optional(),
    assignedTo: objectId('employee id').optional(),
    overdue: z.enum(['true', 'false']).optional(),
  }),
});

export const idParamSchema = z.object({ params: idParams });

export const downloadSchema = z.object({
  params: z.object({
    id: objectId('task id'),
    filename: z.string().regex(/^task-\d+-[a-f0-9]{12}\.[a-z]+$/, 'Invalid file'),
  }),
});
