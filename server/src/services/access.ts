import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { Errors } from '../utils/http.js';

/** Applies row-level access rules so frontend role checks are never trusted. */
export function employeeScope(user: AuthUser, requestedEmployeeId?: string): Prisma.EmployeeWhereInput {
  const isPrivileged = user.role === 'SUPER_ADMIN' || user.role === 'HR_MANAGER';

  if (requestedEmployeeId && !isPrivileged && requestedEmployeeId !== user.employeeId) {
    throw Errors.forbidden('You can only access your own employee record');
  }

  if (user.role === 'EMPLOYEE') {
    return { id: user.employeeId ?? '' };
  }

  if (user.role === 'DEPARTMENT_MANAGER') {
    return {
      departmentId: user.departmentId ?? '',
      ...(requestedEmployeeId ? { id: requestedEmployeeId } : {}),
    };
  }

  return requestedEmployeeId ? { id: requestedEmployeeId } : {};
}

export async function logActivity(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  description: string,
): Promise<void> {
  await prisma.activityLog.create({ data: { actorId, action, entity, entityId, description } });
}

// Imported lazily to keep the helper dependency graph small and avoid cycles.
import { prisma } from '../config/prisma.js';
