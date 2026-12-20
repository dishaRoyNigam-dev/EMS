import { z } from 'zod';
import { objectId, dateOnly, pagination } from './common.js';

const leaveType = z.enum(['casual', 'sick', 'earned', 'unpaid']);

export const applyLeaveSchema = z.object({
  body: z.object({
    leaveType,
    startDate: dateOnly,
    endDate: dateOnly,
    reason: z.string().trim().min(5, 'Reason min 5 chars').max(500),
  }),
});

export const reviewLeaveSchema = z.object({
  params: z.object({ id: objectId('leave id') }),
  body: z
    .object({
      action: z.enum(['approve', 'reject']),
      reviewNote: z.string().trim().max(500).optional(),
    })
    .refine((b) => b.action !== 'reject' || !!b.reviewNote, {
      message: 'A reason is required when rejecting',
      path: ['reviewNote'],
    }),
});

export const listLeavesSchema = z.object({
  query: z.object({
    ...pagination,
    status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).optional(),
    leaveType: leaveType.optional(),
    employeeId: objectId('employee id').optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: objectId() }) });

export const myBalanceSchema = z.object({
  query: z.object({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
});

export const balanceParamsSchema = z.object({
  params: z.object({ employeeId: objectId('employee id') }),
  query: z.object({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
});

const total = z.coerce.number().int().min(0).max(1000);
export const updateBalanceSchema = z.object({
  params: z.object({ employeeId: objectId('employee id') }),
  body: z.object({
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    balances: z
      .object({
        casual: z.object({ total }).partial().optional(),
        sick: z.object({ total }).partial().optional(),
        earned: z.object({ total }).partial().optional(),
        unpaid: z.object({ total }).partial().optional(),
      })
      .default({}),
  }),
});
