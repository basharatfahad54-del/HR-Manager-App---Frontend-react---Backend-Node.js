import { z } from 'zod';

export const leaveApplySchema = z
  .object({
    employeeId: z.string().trim().optional(),
    type: z.enum(['ANNUAL', 'SICK', 'CASUAL']),
    startDate: z.string(),
    endDate: z.string(),
    reason: z.string().trim().min(5).max(1000),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  });

export const leaveReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']),
  note: z.string().trim().max(500).optional(),
});

export const leaveListSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  employeeId: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']).optional(),
  type: z.enum(['ANNUAL', 'SICK', 'CASUAL']).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sort: z.enum(['createdAt', 'startDate', 'status', 'days']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const leaveBalanceSchema = z.object({
  employeeId: z.string().trim().optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});
