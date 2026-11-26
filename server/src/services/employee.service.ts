import { prisma } from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { endOfDay, startOfDay } from '../utils/dates.js';
import { Errors, pagination, paginationMeta } from '../utils/http.js';
import { caseInsensitiveContains } from '../utils/prisma.js';
import type {
  employeeCreateSchema,
  employeeListSchema,
  employeeUpdateSchema,
} from '../validators/employee.js';
import { z } from 'zod';
import { employeeScope, logActivity } from './access.js';

const employeeInclude = {
  department: { select: { id: true, name: true, code: true } },
  reportingManager: { select: { id: true, firstName: true, lastName: true, employeeId: true } },
} satisfies Prisma.EmployeeInclude;

type EmployeeRecord = Prisma.EmployeeGetPayload<{ include: typeof employeeInclude }>;

export function toEmployeeDto(employee: EmployeeRecord) {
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
    departmentId: employee.departmentId,
    departmentName: employee.department?.name ?? null,
    departmentCode: employee.department?.code ?? null,
    reportingManagerId: employee.reportingManagerId,
    reportingManagerName: employee.reportingManager
      ? `${employee.reportingManager.firstName} ${employee.reportingManager.lastName}`
      : null,
    createdAt: employee.createdAt,
    updatedAt: employee.updatedAt,
  };
}

export type EmployeeDto = ReturnType<typeof toEmployeeDto>;

async function nextEmployeeId(): Promise<string> {
  let number = (await prisma.employee.count()) + 1;
  let candidate = `EMP-${String(number).padStart(3, '0')}`;
  while (await prisma.employee.findUnique({ where: { employeeId: candidate } })) {
    number += 1;
    candidate = `EMP-${String(number).padStart(3, '0')}`;
  }
  return candidate;
}

export async function listEmployees(query: z.infer<typeof employeeListSchema>, user: AuthUser) {
  const { page, limit, skip } = pagination(query, 10);
  const where: Prisma.EmployeeWhereInput = { AND: [employeeScope(user, query.departmentId ? undefined : undefined)] };

  if (query.q) {
    where.OR = [
      { firstName: caseInsensitiveContains(query.q) },
      { lastName: caseInsensitiveContains(query.q) },
      { email: caseInsensitiveContains(query.q) },
      { employeeId: caseInsensitiveContains(query.q) },
      { designation: caseInsensitiveContains(query.q) },
    ];
  }
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.status) where.status = query.status;
  if (query.employmentType) where.employmentType = query.employmentType;
  if (query.managerId) where.reportingManagerId = query.managerId;
  if (query.fromDate || query.toDate) {
    where.joiningDate = {
      ...(query.fromDate ? { gte: startOfDay(query.fromDate) } : {}),
      ...(query.toDate ? { lte: endOfDay(query.toDate) } : {}),
    };
  }

  const [employees, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      include: employeeInclude,
      orderBy: { [query.sort]: query.order },
      skip,
      take: limit,
    }),
    prisma.employee.count({ where }),
  ]);

  return {
    items: employees.map(toEmployeeDto),
    meta: paginationMeta(page, limit, total),
  };
}

export async function getEmployee(id: string, user: AuthUser) {
  const where = { AND: [employeeScope(user, id), { id }] };
  const employee = await prisma.employee.findFirst({
    where,
    include: {
      ...employeeInclude,
      reportees: { select: { id: true, firstName: true, lastName: true, employeeId: true } },
      leaveBalances: { where: { year: new Date().getFullYear() } },
      _count: { select: { attendances: true, leaveRequests: true } },
    },
  });
  if (!employee) throw Errors.notFound('Employee not found');

  return {
    ...toEmployeeDto(employee),
    reportees: employee.reportees,
    leaveBalances: employee.leaveBalances.map((balance) => ({
      ...balance,
      remaining: balance.total - balance.used,
    })),
    attendanceRecords: employee._count.attendances,
    leaveRequests: employee._count.leaveRequests,
  };
}

async function validateReferences(data: {
  departmentId?: string | null;
  reportingManagerId?: string | null;
  email?: string;
  employeeId?: string;
}, excludeId?: string) {
  if (data.departmentId) {
    const department = await prisma.department.findUnique({ where: { id: data.departmentId } });
    if (!department) throw Errors.badRequest('Selected department does not exist');
  }
  if (data.reportingManagerId) {
    const manager = await prisma.employee.findUnique({ where: { id: data.reportingManagerId } });
    if (!manager) throw Errors.badRequest('Selected reporting manager does not exist');
    if (manager.id === excludeId) throw Errors.badRequest('An employee cannot report to themselves');
  }
  if (data.email) {
    const existing = await prisma.employee.findUnique({ where: { email: data.email.toLowerCase().trim() } });
    if (existing && existing.id !== excludeId) throw Errors.conflict('An employee with this email already exists');
  }
  if (data.employeeId) {
    const existing = await prisma.employee.findUnique({ where: { employeeId: data.employeeId } });
    if (existing && existing.id !== excludeId) throw Errors.conflict('This employee ID is already in use');
  }
}

export async function createEmployee(input: z.infer<typeof employeeCreateSchema>, actor: AuthUser) {
  await validateReferences(input);
  const employeeId = input.employeeId ?? (await nextEmployeeId());
  const year = new Date().getFullYear();

  const employee = await prisma.employee.create({
    data: {
      employeeId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase().trim(),
      phone: input.phone,
      photoUrl: input.photoUrl,
      gender: input.gender ?? null,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      address: input.address,
      designation: input.designation,
      joiningDate: new Date(input.joiningDate),
      employmentType: input.employmentType,
      salary: input.salary ?? null,
      status: input.status,
      departmentId: input.departmentId || null,
      reportingManagerId: input.reportingManagerId || null,
      leaveBalances: {
        create: [
          { year, type: 'ANNUAL', total: 18 },
          { year, type: 'SICK', total: 10 },
          { year, type: 'CASUAL', total: 12 },
        ],
      },
    },
    include: employeeInclude,
  });

  await logActivity(
    actor.id,
    'CREATE',
    'Employee',
    employee.id,
    `Added employee ${employee.firstName} ${employee.lastName} (${employee.employeeId})`,
  );
  return toEmployeeDto(employee);
}

export async function updateEmployee(id: string, input: z.infer<typeof employeeUpdateSchema>, actor: AuthUser) {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Employee not found');

  await validateReferences(
    {
      departmentId: input.departmentId,
      reportingManagerId: input.reportingManagerId,
      email: input.email,
      employeeId: input.employeeId,
    },
    id,
  );

  const updated = await prisma.employee.update({
    where: { id },
    data: {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.email !== undefined ? { email: input.email.toLowerCase().trim() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl || null } : {}),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      ...(input.dateOfBirth !== undefined
        ? { dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null }
        : {}),
      ...(input.address !== undefined ? { address: input.address || null } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId || null } : {}),
      ...(input.designation !== undefined ? { designation: input.designation } : {}),
      ...(input.joiningDate !== undefined ? { joiningDate: new Date(input.joiningDate) } : {}),
      ...(input.employmentType !== undefined ? { employmentType: input.employmentType } : {}),
      ...(input.salary !== undefined ? { salary: input.salary } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.reportingManagerId !== undefined
        ? { reportingManagerId: input.reportingManagerId || null }
        : {}),
    },
    include: employeeInclude,
  });

  await logActivity(
    actor.id,
    'UPDATE',
    'Employee',
    id,
    `Updated employee ${updated.firstName} ${updated.lastName}`,
  );
  return toEmployeeDto(updated);
}

export async function deleteEmployee(id: string, actor: AuthUser) {
  const employee = await prisma.employee.findUnique({ where: { id }, include: { user: true } });
  if (!employee) throw Errors.notFound('Employee not found');
  if (employee.user?.role === 'SUPER_ADMIN') throw Errors.forbidden('A super administrator cannot be deleted');
  if (actor.employeeId === id) throw Errors.forbidden('You cannot delete your own employee record');

  await prisma.employee.delete({ where: { id } });
  await logActivity(actor.id, 'DELETE', 'Employee', id, `Deleted employee ${employee.firstName} ${employee.lastName}`);
}
