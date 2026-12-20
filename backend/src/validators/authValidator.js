import { z } from 'zod';
import { password } from './common.js';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email('Invalid email format'),
    password: z.string().min(1, 'Password is required').max(200),
  }),
});

export const changePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: password,
    })
    .refine((b) => b.currentPassword !== b.newPassword, {
      message: 'New password must be different from the current one',
      path: ['newPassword'],
    }),
});
