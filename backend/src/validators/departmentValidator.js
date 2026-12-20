import { z } from 'zod';
import { objectId, nullableObjectId } from './common.js';

export const createDepartmentSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Min 2 chars').max(80),
    description: z.string().trim().max(500).optional(),
    managerId: nullableObjectId('manager').optional(),
  }),
});

export const updateDepartmentSchema = z.object({
  params: z.object({ id: objectId('department id') }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    managerId: nullableObjectId('manager').optional(),
    isActive: z.boolean().optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: objectId() }) });
