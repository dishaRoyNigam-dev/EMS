import { z } from 'zod';

export const applyLeaveSchema = z.object({
  body: z.object({
    leaveType: z.enum(['casual', 'sick', 'earned', 'unpaid']),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    reason: z.string().min(5, 'Reason min 5 chars').max(500),
  }),
});

export const reviewLeaveSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid leave id'),
  }),
  body: z.object({
    action: z.enum(['approve', 'reject']),
    reviewNote: z.string().max(500).optional(),
  }),
});

export const listLeavesSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
    status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).optional(),
    leaveType: z.enum(['casual', 'sick', 'earned', 'unpaid']).optional(),
    employeeId: z.string().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id'),
  }),
});

export const balanceParamsSchema = z.object({
  params: z.object({
    employeeId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid employee id'),
  }),
  query: z.object({
    year: z.coerce.number().min(2000).max(2100).optional(),
  }),
});