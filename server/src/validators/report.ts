import { z } from 'zod';

export const reportQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  departmentId: z.string().trim().optional(),
  format: z.enum(['json', 'csv']).default('json'),
});

export const reportTypeSchema = z.enum(['employees', 'departments', 'attendance', 'leaves', 'joining']);
