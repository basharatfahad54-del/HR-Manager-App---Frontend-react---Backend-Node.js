import { prisma } from '../config/prisma.js';
import type { AuthUser } from '../types/domain.js';
import { Errors } from '../utils/http.js';
import { z } from 'zod';
import { logActivity } from './access.js';
import { getBalances, listLeaves } from './leave.service.js';
import { listAttendance } from './attendance.service.js';

export const profileUpdateSchema = z.object({
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(500).optional(),
  photoUrl: z.string().trim().max(500).optional(),
  dateOfBirth: z.string().optional().nullable(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional().nullable(),
});

export async function getProfile(actor: AuthUser) {
  if (!actor.employeeId) throw Errors.notFound('No employee profile is linked to this account');
  const employee = await prisma.employee.findUnique({
    where: { id: actor.employeeId },
    include: {
      department: { select: { id: true, name: true, code: true } },
      reportingManager: { select: { firstName: true, lastName: true } },
      user: { select: { id: true, email: true, role: true, lastLoginAt: true } },
    },
  });
  if (!employee) throw Errors.notFound('Employee profile not found');
  return {
    id: employee.id,
    employeeId: employee.employeeId,
    firstName: employee.firstName,
    lastName: employee.lastName,
    fullName: `${employee.firstName} ${employee.lastName}`,
    email: employee.email,
    phone: employee.phone,
    photoUrl: employee.photoUrl,
    gender: employee.gender,
    dateOfBirth: employee.dateOfBirth,
    address: employee.address,
    designation: employee.designation,
    joiningDate: employee.joiningDate,
    employmentType: employee.employmentType,
    salary: employee.salary === null ? null : Number(employee.salary),
    status: employee.status,
    department: employee.department,
    reportingManager: employee.reportingManager
      ? `${employee.reportingManager.firstName} ${employee.reportingManager.lastName}`
      : null,
    account: employee.user,
  };
}

export async function updateProfile(input: z.infer<typeof profileUpdateSchema>, actor: AuthUser) {
  if (!actor.employeeId) throw Errors.notFound('No employee profile is linked to this account');
  const employee = await prisma.employee.update({
    where: { id: actor.employeeId },
    data: {
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.address !== undefined ? { address: input.address || null } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl || null } : {}),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      ...(input.dateOfBirth !== undefined
        ? { dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null }
        : {}),
    },
  });
  await logActivity(actor.id, 'UPDATE', 'Profile', employee.id, 'Updated personal information');
  return getProfile(actor);
}

export async function getProfileAttendance(actor: AuthUser) {
  return listAttendance({ page: 1, limit: 20, sort: 'date', order: 'desc' }, actor);
}

export async function getProfileLeaves(actor: AuthUser) {
  return listLeaves({ page: 1, limit: 20, sort: 'createdAt', order: 'desc' }, actor);
}

export async function getProfileBalances(actor: AuthUser) {
  return getBalances({}, actor);
}
