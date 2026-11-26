import { z } from 'zod';

export const departmentCreateSchema = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9-]{2,50}$/).optional(),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  managerId: z.string().trim().optional().nullable(),
});

export const departmentUpdateSchema = departmentCreateSchema.partial();

export const departmentListSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  q: z.string().trim().optional(),
  sort: z.enum(['name', 'code', 'createdAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
