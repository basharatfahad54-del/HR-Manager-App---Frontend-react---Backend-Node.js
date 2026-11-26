import { prisma } from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { addDays, monthKey, startOfDay } from '../utils/dates.js';
import { employeeScope } from './access.js';

export async function getDashboard(user: AuthUser) {
  const scope = employeeScope(user);
  const today = startOfDay(new Date());
  const thirtyDaysAgo = addDays(today, -30);
  const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);

  const employeeWhere: Prisma.EmployeeWhereInput = scope;
  const activeWhere: Prisma.EmployeeWhereInput = { AND: [scope, { status: 'ACTIVE' }] };
  const inactiveWhere: Prisma.EmployeeWhereInput = { AND: [scope, { status: 'INACTIVE' }] };
  const onLeaveWhere: Prisma.EmployeeWhereInput = { AND: [scope, { status: 'ON_LEAVE' }] };
  const newHireWhere: Prisma.EmployeeWhereInput = { AND: [scope, { joiningDate: { gte: thirtyDaysAgo } }] };

  const [
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    employeesOnLeave,
    newEmployees,
    departments,
    pendingLeaves,
    approvedLeaveToday,
    todayAttendance,
    departmentRows,
    growthRows,
    recentActivities,
  ] = await Promise.all([
    prisma.employee.count({ where: employeeWhere }),
    prisma.employee.count({ where: activeWhere }),
    prisma.employee.count({ where: inactiveWhere }),
    prisma.employee.count({ where: onLeaveWhere }),
    prisma.employee.count({ where: newHireWhere }),
    user.role === 'EMPLOYEE' || user.role === 'DEPARTMENT_MANAGER'
      ? prisma.department.count({ where: { id: user.departmentId ?? '' } })
      : prisma.department.count(),
    prisma.leaveRequest.count({ where: { status: 'PENDING', employee: { AND: [scope] } } }),
    prisma.leaveRequest.count({
      where: {
        status: 'APPROVED',
        startDate: { lte: today },
        endDate: { gte: today },
        employee: { AND: [scope] },
      },
    }),
    prisma.attendance.count({ where: { date: today, employee: { AND: [scope] } } }),
    prisma.employee.groupBy({ by: ['departmentId'], where: scope, _count: { _all: true } }),
    prisma.employee.findMany({
      where: { AND: [scope, { joiningDate: { gte: sixMonthsAgo } }] },
      select: { joiningDate: true },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, action: true, entity: true, description: true, createdAt: true },
    }),
  ]);

  const departmentIds = departmentRows.map((row) => row.departmentId).filter((id): id is string => Boolean(id));
  const departmentNames = departmentIds.length
    ? await prisma.department.findMany({ where: { id: { in: departmentIds } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(departmentNames.map((department) => [department.id, department.name]));
  const departmentStats = departmentRows.map((row) => ({
    departmentId: row.departmentId,
    departmentName: row.departmentId ? (nameById.get(row.departmentId) ?? 'Unknown') : 'Unassigned',
    count: row._count._all,
  }));

  const growthMap = new Map<string, number>();
  for (let index = 5; index >= 0; index -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - index, 1);
    growthMap.set(monthKey(date), 0);
  }
  for (const row of growthRows) {
    const key = monthKey(new Date(row.joiningDate));
    if (growthMap.has(key)) growthMap.set(key, (growthMap.get(key) ?? 0) + 1);
  }

  return {
    stats: {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      employeesOnLeave: employeesOnLeave + approvedLeaveToday,
      totalDepartments: departments,
      newEmployees,
      pendingLeaves,
      todayAttendance,
    },
    departmentStats,
    growth: [...growthMap.entries()].map(([month, employees]) => ({ month, employees })),
    recentActivities,
  };
}
