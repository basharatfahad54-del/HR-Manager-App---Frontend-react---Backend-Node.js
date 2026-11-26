import { prisma } from '../config/prisma.js';
import type { AuthUser } from '../types/domain.js';
import { endOfDay, monthKey, startOfDay } from '../utils/dates.js';
import type { z } from 'zod';
import type { reportQuerySchema } from '../validators/report.js';
import { employeeScope } from './access.js';
import { attendanceReport } from './attendance.service.js';
import { leaveStats } from './leave.service.js';
import { listEmployees } from './employee.service.js';

export type ReportQuery = z.infer<typeof reportQuerySchema>;

export async function employeeDistribution(actor: AuthUser) {
  const scope = employeeScope(actor);
  const [byDepartment, byStatus, byType, byGender] = await Promise.all([
    prisma.employee.groupBy({ by: ['departmentId'], where: scope, _count: { _all: true } }),
    prisma.employee.groupBy({ by: ['status'], where: scope, _count: { _all: true } }),
    prisma.employee.groupBy({ by: ['employmentType'], where: scope, _count: { _all: true } }),
    prisma.employee.groupBy({ by: ['gender'], where: scope, _count: { _all: true } }),
  ]);
  const departmentIds = byDepartment.map((row) => row.departmentId).filter((id): id is string => Boolean(id));
  const departments = departmentIds.length
    ? await prisma.department.findMany({ where: { id: { in: departmentIds } }, select: { id: true, name: true } })
    : [];
  const names = new Map(departments.map((department) => [department.id, department.name]));

  return {
    byDepartment: byDepartment.map((row) => ({
      name: row.departmentId ? (names.get(row.departmentId) ?? 'Unassigned') : 'Unassigned',
      count: row._count._all,
    })),
    byStatus: byStatus.map((row) => ({ name: row.status, count: row._count._all })),
    byEmploymentType: byType.map((row) => ({ name: row.employmentType, count: row._count._all })),
    byGender: byGender.map((row) => ({ name: row.gender ?? 'NOT_SPECIFIED', count: row._count._all })),
  };
}

export async function departmentDistribution(actor: AuthUser) {
  const scope = employeeScope(actor);
  const rows = await prisma.employee.groupBy({ by: ['departmentId'], where: scope, _count: { _all: true } });
  const ids = rows.map((row) => row.departmentId).filter((id): id is string => Boolean(id));
  const departments = ids.length
    ? await prisma.department.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true, code: true, description: true, createdAt: true },
      })
    : [];
  const byId = new Map(departments.map((department) => [department.id, department]));
  return rows.map((row) => {
    const department = row.departmentId ? byId.get(row.departmentId) : undefined;
    return {
      id: row.departmentId ?? 'unassigned',
      name: department?.name ?? 'Unassigned',
      code: department?.code ?? '-',
      description: department?.description ?? '',
      createdAt: department?.createdAt ?? null,
      employeeCount: row._count._all,
    };
  });
}

export async function joiningReport(query: ReportQuery, actor: AuthUser) {
  const from = query.fromDate ? startOfDay(query.fromDate) : startOfDay(new Date(Date.now() - 365 * 86_400_000));
  const to = query.toDate ? endOfDay(query.toDate) : endOfDay(new Date());
  const employees = await prisma.employee.findMany({
    where: {
      AND: [
        employeeScope(actor),
        { joiningDate: { gte: from, lte: to } },
        ...(query.departmentId ? [{ departmentId: query.departmentId }] : []),
      ],
    },
    include: { department: { select: { name: true } } },
    orderBy: { joiningDate: 'asc' },
  });
  const byMonthMap = new Map<string, number>();
  for (const employee of employees) {
    const key = monthKey(new Date(employee.joiningDate));
    byMonthMap.set(key, (byMonthMap.get(key) ?? 0) + 1);
  }
  return {
    period: { from, to },
    totalJoined: employees.length,
    byMonth: [...byMonthMap.entries()].map(([month, count]) => ({ month, count })),
    employees: employees.map((employee) => ({
      employeeId: employee.employeeId,
      name: `${employee.firstName} ${employee.lastName}`,
      email: employee.email,
      designation: employee.designation,
      department: employee.department?.name ?? 'Unassigned',
      joiningDate: employee.joiningDate,
    })),
  };
}

export async function buildReport(type: string, query: ReportQuery, actor: AuthUser) {
  switch (type) {
    case 'employees':
      return employeeDistribution(actor);
    case 'departments':
      return departmentDistribution(actor);
    case 'attendance':
      return attendanceReport({ fromDate: query.fromDate, toDate: query.toDate, departmentId: query.departmentId }, actor);
    case 'leaves':
      return leaveStats({ fromDate: query.fromDate, toDate: query.toDate }, actor);
    case 'joining':
      return joiningReport(query, actor);
    default:
      return listEmployees(
        {
          page: 1,
          limit: 100,
          q: undefined,
          departmentId: query.departmentId,
          status: undefined,
          employmentType: undefined,
          managerId: undefined,
          fromDate: query.fromDate,
          toDate: query.toDate,
          sort: 'createdAt',
          order: 'desc',
        },
        actor,
      );
  }
}
