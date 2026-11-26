import { z } from 'zod';

export const checkInSchema = z.object({
  employeeId: z.string().trim().optional(),
  date: z.string().optional(),
  checkIn: z.string().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const checkOutSchema = z.object({
  employeeId: z.string().trim().optional(),
  date: z.string().optional(),
  checkOut: z.string().optional(),
});

export const attendanceListSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  employeeId: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
  status: z.enum(['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT']).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sort: z.enum(['date', 'checkIn', 'status']).default('date'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const attendanceReportSchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  departmentId: z.string().trim().optional(),
});
