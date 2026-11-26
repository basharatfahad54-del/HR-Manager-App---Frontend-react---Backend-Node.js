import { prisma } from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { Errors, pagination, paginationMeta } from '../utils/http.js';
import { caseInsensitiveContains } from '../utils/prisma.js';
import type { z } from 'zod';
import type {
  departmentCreateSchema,
  departmentListSchema,
  departmentUpdateSchema,
} from '../validators/department.js';
import { logActivity } from './access.js';

const include = {
  manager: { select: { id: true, employeeId: true, firstName: true, lastName: true, designation: true } },
  _count: { select: { employees: true } },
} satisfies Prisma.DepartmentInclude;

type DepartmentRecord = Prisma.DepartmentGetPayload<{ include: typeof include }>;

function toDto(department: DepartmentRecord) {
  return {
    id: department.id,
    code: department.code,
    name: department.name,
    description: department.description,
    managerId: department.managerId,
    managerName: department.manager
      ? `${department.manager.firstName} ${department.manager.lastName}`
      : null,
    employeeCount: department._count.employees,
    createdAt: department.createdAt,
    updatedAt: department.updatedAt,
  };
}

async function nextDepartmentCode(): Promise<string> {
  let number = (await prisma.department.count()) + 1;
  let candidate = `DEP-${String(number).padStart(3, '0')}`;
  while (await prisma.department.findUnique({ where: { code: candidate } })) {
    number += 1;
    candidate = `DEP-${String(number).padStart(3, '0')}`;
  }
  return candidate;
}

export async function listDepartments(query: z.infer<typeof departmentListSchema>) {
  const { page, limit, skip } = pagination(query, 10);
  const where: Prisma.DepartmentWhereInput = query.q
    ? {
        OR: [
          { name: caseInsensitiveContains(query.q) },
          { code: caseInsensitiveContains(query.q) },
          { description: caseInsensitiveContains(query.q) },
        ],
      }
    : {};

  const [departments, total] = await Promise.all([
    prisma.department.findMany({
      where,
      include,
      orderBy: { [query.sort]: query.order },
      skip,
      take: limit,
    }),
    prisma.department.count({ where }),
  ]);

  return { items: departments.map(toDto), meta: paginationMeta(page, limit, total) };
}

export async function getDepartment(id: string) {
  const department = await prisma.department.findUnique({
    where: { id },
    include: {
      ...include,
      employees: {
        select: {
          id: true,
          employeeId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          status: true,
          photoUrl: true,
        },
        orderBy: { firstName: 'asc' },
      },
    },
  });
  if (!department) throw Errors.notFound('Department not found');
  return { ...toDto(department), employees: department.employees };
}

async function validateManager(managerId?: string | null) {
  if (!managerId) return;
  const manager = await prisma.employee.findUnique({ where: { id: managerId } });
  if (!manager) throw Errors.badRequest('Selected manager does not exist');
}

export async function createDepartment(input: z.infer<typeof departmentCreateSchema>, actor: AuthUser) {
  await validateManager(input.managerId);
  const department = await prisma.department.create({
    data: {
      code: input.code ?? (await nextDepartmentCode()),
      name: input.name,
      description: input.description || null,
      managerId: input.managerId || null,
    },
    include,
  });
  await logActivity(actor.id, 'CREATE', 'Department', department.id, `Created department ${department.name}`);
  return toDto(department);
}

export async function updateDepartment(
  id: string,
  input: z.infer<typeof departmentUpdateSchema>,
  actor: AuthUser,
) {
  await validateManager(input.managerId);
  const department = await prisma.department.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.description !== undefined ? { description: input.description || null } : {}),
      ...(input.managerId !== undefined ? { managerId: input.managerId || null } : {}),
    },
    include,
  });
  await logActivity(actor.id, 'UPDATE', 'Department', id, `Updated department ${department.name}`);
  return toDto(department);
}

export async function deleteDepartment(id: string, actor: AuthUser) {
  const department = await prisma.department.findUnique({ where: { id } });
  if (!department) throw Errors.notFound('Department not found');
  await prisma.department.delete({ where: { id } });
  await logActivity(actor.id, 'DELETE', 'Department', id, `Deleted department ${department.name}`);
}

export async function getDepartmentOptions() {
  const departments = await prisma.department.findMany({
    select: { id: true, name: true, code: true },
    orderBy: { name: 'asc' },
  });
  return departments;
}
