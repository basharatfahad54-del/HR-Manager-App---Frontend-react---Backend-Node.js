import { z } from 'zod';

const optionalText = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.string().trim().optional(),
);

const nullableDate = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.string().datetime({ offset: true }).optional(),
);

export const employeeCreateSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{2,50}$/, 'Employee ID may only contain letters, numbers and hyphens')
    .optional(),
  firstName: z.string().trim().min(2).max(100),
  lastName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: optionalText,
  photoUrl: optionalText,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).nullable().optional(),
  dateOfBirth: nullableDate,
  address: optionalText,
  departmentId: z.string().trim().optional().nullable(),
  designation: z.string().trim().min(2).max(150),
  joiningDate: z.string().datetime({ offset: true, message: 'Joining date must be a valid date' }),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  salary: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED']).default('ACTIVE'),
  reportingManagerId: z.string().trim().optional().nullable(),
});

export const employeeUpdateSchema = employeeCreateSchema.partial();

export const employeeListSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  q: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED']).optional(),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).optional(),
  managerId: z.string().trim().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sort: z
    .enum(['firstName', 'lastName', 'employeeId', 'joiningDate', 'designation', 'status', 'createdAt', 'salary'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
