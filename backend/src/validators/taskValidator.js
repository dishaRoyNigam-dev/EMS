import { z } from 'zod';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(150),
    description: z.string().min(5).max(2000),
    assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid employee id'),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    deadline: z.string().min(1, 'Deadline is required'),
    estimatedHours: z.coerce.number().min(0).optional(),
  }),
});

export const updateTaskSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid task id'),
  }),
  body: z.object({
    title: z.string().min(3).max(150).optional(),
    description: z.string().min(5).max(2000).optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    deadline: z.string().optional(),
    estimatedHours: z.coerce.number().min(0).optional(),
    assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  }),
});

export const updateStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid task id'),
  }),
  body: z.object({
    status: z.enum(['in-progress', 'submitted']),
    note: z.string().max(1000).optional(),
    actualHours: z.coerce.number().min(0).optional(),
  }),
});

export const reviewTaskSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid task id'),
  }),
  body: z.object({
    action: z.enum(['approve', 'reject']),
    note: z.string().max(1000).optional(),
    rating: z.coerce.number().min(1).max(5).optional(),
  }),
});

export const commentSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid task id'),
  }),
  body: z.object({
    text: z.string().min(1).max(1000),
  }),
});

export const listTasksSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
    status: z
      .enum(['pending', 'in-progress', 'submitted', 'approved', 'rejected', 'cancelled'])
      .optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    assignedTo: z.string().optional(),
    overdue: z.enum(['true', 'false']).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
  }),
});