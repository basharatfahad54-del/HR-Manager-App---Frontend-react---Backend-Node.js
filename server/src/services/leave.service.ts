import { prisma } from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { endOfDay, startOfDay, workingDaysBetween } from '../utils/dates.js';
import { Errors, pagination, paginationMeta } from '../utils/http.js';
import type { z } from 'zod';
import type {
  leaveApplySchema,
  leaveBalanceSchema,
  leaveListSchema,
  leaveReviewSchema,
} from '../validators/leave.js';
import { employeeScope, logActivity } from './access.js';

const include = {
  employee: {
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      departmentId: true,
      photoUrl: true,
    },
  },
  reviewer: { select: { id: true, email: true } },
} satisfies Prisma.LeaveRequestInclude;

function toDto(record: Prisma.LeaveRequestGetPayload<{ include: typeof include }>) {
  return {
    id: record.id,
    employeeId: record.employeeId,
    employeeName: `${record.employee.firstName} ${record.employee.lastName}`,
    employeeCode: record.employee.employeeId,
    departmentId: record.employee.departmentId,
    type: record.type,
    startDate: record.startDate,
    endDate: record.endDate,
    days: record.days,
    reason: record.reason,
    status: record.status,
    reviewerId: record.reviewerId,
    reviewerEmail: record.reviewer?.email ?? null,
    reviewedAt: record.reviewedAt,
    reviewNote: record.reviewNote,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function day(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00.000Z`);
  return startOfDay(new Date(value));
}

export async function getBalances(query: z.infer<typeof leaveBalanceSchema>, actor: AuthUser) {
  const year = query.year ?? new Date().getFullYear();
  const targetId = query.employeeId ? await resolveEmployee(actor, query.employeeId) : actor.employeeId;
  if (!targetId && actor.role !== 'SUPER_ADMIN' && actor.role !== 'HR_MANAGER') {
    throw Errors.badRequest('employeeId is required');
  }
  const balances = await prisma.leaveBalance.findMany({
    where: { year, ...(targetId ? { employeeId: targetId } : {}) },
    include: {
      employee: { select: { firstName: true, lastName: true, employeeId: true, departmentId: true } },
    },
    orderBy: [{ employee: { firstName: 'asc' } }, { type: 'asc' }],
  });
  return balances.map((balance) => ({
    id: balance.id,
    employeeId: balance.employeeId,
    employeeName: `${balance.employee.firstName} ${balance.employee.lastName}`,
    employeeCode: balance.employee.employeeId,
    departmentId: balance.employee.departmentId,
    year: balance.year,
    type: balance.type,
    total: balance.total,
    used: balance.used,
    remaining: balance.total - balance.used,
  }));
}

async function resolveEmployee(actor: AuthUser, requestedId?: string): Promise<string | null> {
  if (!requestedId) return actor.employeeId ?? null;
  const employee = await prisma.employee.findFirst({
    where: { AND: [employeeScope(actor, requestedId), { id: requestedId }] },
    select: { id: true },
  });
  if (!employee) throw Errors.notFound('Employee not found');
  return employee.id;
}

export async function listLeaves(query: z.infer<typeof leaveListSchema>, actor: AuthUser) {
  const { page, limit, skip } = pagination(query, 10);
  const targetId = query.employeeId ? await resolveEmployee(actor, query.employeeId) : undefined;
  const where: Prisma.LeaveRequestWhereInput = {
    employee: {
      AND: [
        employeeScope(actor, targetId ?? undefined),
        ...(query.departmentId ? [{ departmentId: query.departmentId }] : []),
      ],
    },
    ...(targetId ? { employeeId: targetId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.fromDate || query.toDate
      ? {
          startDate: {
            ...(query.fromDate ? { gte: startOfDay(query.fromDate) } : {}),
            ...(query.toDate ? { lte: endOfDay(query.toDate) } : {}),
          },
        }
      : {}),
  };

  const [records, total] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      include,
      orderBy: { [query.sort]: query.order },
      skip,
      take: limit,
    }),
    prisma.leaveRequest.count({ where }),
  ]);
  return { items: records.map(toDto), meta: paginationMeta(page, limit, total) };
}

export async function applyLeave(input: z.infer<typeof leaveApplySchema>, actor: AuthUser) {
  const employeeId = await resolveEmployee(actor, input.employeeId);
  if (!employeeId) throw Errors.badRequest('employeeId is required');

  const startDate = day(input.startDate);
  const endDate = day(input.endDate);
  const days = workingDaysBetween(startDate, endDate);

  const overlapping = await prisma.leaveRequest.findFirst({
    where: {
      employeeId,
      status: { in: ['PENDING', 'APPROVED'] },
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    },
  });
  if (overlapping) throw Errors.conflict('A pending or approved leave already overlaps these dates');

  const [balance, pending] = await Promise.all([
    prisma.leaveBalance.findUnique({
      where: { employeeId_year_type: { employeeId, year: startDate.getFullYear(), type: input.type } },
    }),
    prisma.leaveRequest.aggregate({
      where: { employeeId, type: input.type, status: 'PENDING' },
      _sum: { days: true },
    }),
  ]);
  const total = balance?.total ?? { ANNUAL: 18, SICK: 10, CASUAL: 12 }[input.type];
  const used = (balance?.used ?? 0) + (pending._sum.days ?? 0);
  if (used + days > total) throw Errors.conflict('Insufficient leave balance for this request');

  const record = await prisma.leaveRequest.create({
    data: {
      employeeId,
      type: input.type,
      startDate,
      endDate,
      days,
      reason: input.reason,
      status: 'PENDING',
    },
    include,
  });
  await logActivity(actor.id, 'CREATE', 'LeaveRequest', record.id, `Leave request submitted (${input.type}, ${days} days)`);
  return toDto(record);
}

export async function reviewLeave(id: string, input: z.infer<typeof leaveReviewSchema>, actor: AuthUser) {
  const existing = await prisma.leaveRequest.findUnique({ where: { id }, include });
  if (!existing) throw Errors.notFound('Leave request not found');
  if (existing.status !== 'PENDING') throw Errors.conflict('Only pending leave requests can be reviewed');
  if (actor.role === 'DEPARTMENT_MANAGER' && existing.employee.departmentId !== actor.departmentId) {
    throw Errors.forbidden('You can only review requests from your own department');
  }

  if (input.status === 'APPROVED') {
    const balance = await prisma.leaveBalance.findUnique({
      where: {
        employeeId_year_type: {
          employeeId: existing.employeeId,
          year: existing.startDate.getFullYear(),
          type: existing.type,
        },
      },
    });
    if (!balance || balance.used + existing.days > balance.total) {
      throw Errors.conflict('Insufficient leave balance to approve this request');
    }
  }

  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.leaveRequest.update({
      where: { id },
      data: {
        status: input.status,
        reviewNote: input.note || null,
        reviewerId: actor.id,
        reviewedAt: new Date(),
      },
      include,
    });
    if (input.status === 'APPROVED') {
      await tx.leaveBalance.update({
        where: {
          employeeId_year_type: {
            employeeId: existing.employeeId,
            year: existing.startDate.getFullYear(),
            type: existing.type,
          },
        },
        data: { used: { increment: existing.days } },
      });
    }
    return updated;
  });

  await logActivity(
    actor.id,
    input.status,
    'LeaveRequest',
    id,
    `Leave request ${input.status.toLowerCase()} for ${toDto(record).employeeName}`,
  );
  return toDto(record);
}

export async function cancelLeave(id: string, actor: AuthUser) {
  const existing = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Leave request not found');
  const privileged = actor.role === 'SUPER_ADMIN' || actor.role === 'HR_MANAGER';
  if (!privileged && existing.employeeId !== actor.employeeId) throw Errors.forbidden();
  if (existing.status !== 'PENDING') throw Errors.conflict('Only pending leave requests can be cancelled');

  const record = await prisma.leaveRequest.update({ where: { id }, data: { status: 'CANCELLED' }, include });
  await logActivity(actor.id, 'CANCEL', 'LeaveRequest', id, 'Leave request cancelled');
  return toDto(record);
}

export async function leaveStats(query: { fromDate?: string; toDate?: string }, actor: AuthUser) {
  const from = query.fromDate ? startOfDay(query.fromDate) : startOfDay(new Date(Date.now() - 180 * 86_400_000));
  const to = query.toDate ? endOfDay(query.toDate) : endOfDay(new Date());
  const records = await prisma.leaveRequest.findMany({
    where: {
      startDate: { gte: from, lte: to },
      employee: { AND: [employeeScope(actor)] },
    },
    include,
  });

  const byType = { ANNUAL: 0, SICK: 0, CASUAL: 0 } as Record<string, number>;
  const byStatus = { PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0 } as Record<string, number>;
  const byMonthMap = new Map<string, number>();
  for (const record of records) {
    byType[record.type] += record.days;
    byStatus[record.status] += 1;
    const key = `${record.startDate.getFullYear()}-${String(record.startDate.getMonth() + 1).padStart(2, '0')}`;
    byMonthMap.set(key, (byMonthMap.get(key) ?? 0) + record.days);
  }

  return {
    period: { from, to },
    summary: {
      totalRequests: records.length,
      pending: byStatus.PENDING,
      approved: byStatus.APPROVED,
      rejected: byStatus.REJECTED,
      totalDaysRequested: Object.values(byType).reduce((sum, value) => sum + value, 0),
    },
    byType: Object.entries(byType).map(([type, days]) => ({ type, days })),
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    byMonth: [...byMonthMap.entries()].map(([month, days]) => ({ month, days })),
    requests: records.map(toDto),
  };
}
