import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const resetPasswordSchema = z.object({ token: z.string().min(10), password: strongPassword });

export const registerSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: strongPassword,
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(120, 'Full name is too long'),
  role: z.enum(['EMPLOYEE', 'DEPARTMENT_MANAGER', 'HR_MANAGER']),
});

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1), newPassword: strongPassword })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });
