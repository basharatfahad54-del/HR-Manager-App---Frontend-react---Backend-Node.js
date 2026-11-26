import { prisma } from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import type { AuthUser } from '../types/domain.js';
import { addDays, daysBetween, endOfDay, startOfDay } from '../utils/dates.js';
import { Errors, pagination, paginationMeta } from '../utils/http.js';
import type { z } from 'zod';
import type { attendanceListSchema, attendanceReportSchema, checkInSchema, checkOutSchema } from '../validators/attendance.js';
import { employeeScope, logActivity } from './access.js';

const include = {
  employee: {
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      designation: true,
      departmentId: true,
      photoUrl: true,
    },
  },
} satisfies Prisma.AttendanceInclude;

function toDto(record: Prisma.AttendanceGetPayload<{ include: typeof include }>) {
  return {
    id: record.id,
    employeeId: record.employeeId,
    employeeName: `${record.employee.firstName} ${record.employee.lastName}`,
    employeeCode: record.employee.employeeId,
    departmentId: record.employee.departmentId,
    date: record.date,
    checkIn: record.checkIn,
    checkOut: record.checkOut,
    status: record.status,
    workingMinutes: record.workingMinutes,
    notes: record.notes,
  };
}

function parseDay(value?: string): Date {
  if (!value) return startOfDay(new Date());
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00.000Z`);
  return startOfDay(new Date(value));
}

async function targetEmployeeId(actor: AuthUser, requested?: string): Promise<string> {
  if (requested) {
    const employee = await prisma.employee.findFirst({ where: { AND: [employeeScope(actor, requested), { id: requested }] } });
    if (!employee) throw Errors.notFound('Employee not found');
    return employee.id;
  }
  if (!actor.employeeId) throw Errors.badRequest('employeeId is required for this action');
  return actor.employeeId;
}

export async function checkIn(input: z.infer<typeof checkInSchema>, actor: AuthUser) {
  const employeeId = await targetEmployeeId(actor, input.employeeId);
  const date = parseDay(input.date);
  const checkInTime = input.checkIn ? new Date(input.checkIn) : new Date();
  if (Number.isNaN(checkInTime.getTime())) throw Errors.badRequest('Invalid check-in time');

  const minutes = checkInTime.getUTCHours() * 60 + checkInTime.getUTCMinutes();
  const status = minutes > 9 * 60 + 15 ? 'LATE' : 'PRESENT';
  const existing = await prisma.attendance.findUnique({ where: { employeeId_date: { employeeId, date } } });
  if (existing && !existing.checkOut) throw Errors.conflict('Already checked in and awaiting check-out');

  const record = existing
    ? await prisma.attendance.update({
        where: { id: existing.id },
        data: { checkIn: checkInTime, status, notes: input.notes ?? null, checkOut: null, workingMinutes: null },
        include,
      })
    : await prisma.attendance.create({
        data: { employeeId, date, checkIn: checkInTime, status, notes: input.notes },
        include,
      });

  await logActivity(actor.id, 'CHECK_IN', 'Attendance', record.id, `Check-in recorded for ${toDto(record).employeeName}`);
  return toDto(record);
}

export async function checkOut(input: z.infer<typeof checkOutSchema>, actor: AuthUser) {
  const employeeId = await targetEmployeeId(actor, input.employeeId);
  const date = parseDay(input.date);
  const checkOutTime = input.checkOut ? new Date(input.checkOut) : new Date();
  if (Number.isNaN(checkOutTime.getTime())) throw Errors.badRequest('Invalid check-out time');

  const existing = await prisma.attendance.findUnique({ where: { employeeId_date: { employeeId, date } } });
  if (!existing || !existing.checkIn) throw Errors.badRequest('No check-in found for this date');
  if (existing.checkOut) throw Errors.conflict('Already checked out for this date');

  const workingMinutes = Math.max(0, Math.round((checkOutTime.getTime() - existing.checkIn.getTime()) / 60000));
  const status = workingMinutes < 240 ? 'HALF_DAY' : existing.status;
  const record = await prisma.attendance.update({
    where: { id: existing.id },
    data: { checkOut: checkOutTime, workingMinutes, status },
    include,
  });
  await logActivity(actor.id, 'CHECK_OUT', 'Attendance', record.id, `Check-out recorded for ${toDto(record).employeeName}`);
  return toDto(record);
}

export async function listAttendance(query: z.infer<typeof attendanceListSchema>, actor: AuthUser) {
  const { page, limit, skip } = pagination(query, 10);
  const scope = employeeScope(actor, query.employeeId);
  const where: Prisma.AttendanceWhereInput = {
    employee: { AND: [scope, ...(query.departmentId ? [{ departmentId: query.departmentId }] : [])] },
    ...(query.status ? { status: query.status } : {}),
    ...(query.fromDate || query.toDate
      ? {
          date: {
            ...(query.fromDate ? { gte: startOfDay(query.fromDate) } : {}),
            ...(query.toDate ? { lte: endOfDay(query.toDate) } : {}),
          },
        }
      : {}),
  };

  const [records, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include,
      orderBy: [{ date: query.order }, { employee: { firstName: 'asc' } }],
      skip,
      take: limit,
    }),
    prisma.attendance.count({ where }),
  ]);
  return { items: records.map(toDto), meta: paginationMeta(page, limit, total) };
}

export async function attendanceReport(query: z.infer<typeof attendanceReportSchema>, actor: AuthUser) {
  const from = query.fromDate ? startOfDay(query.fromDate) : startOfDay(addDays(new Date(), -30));
  const to = query.toDate ? endOfDay(query.toDate) : endOfDay(new Date());
  const where: Prisma.AttendanceWhereInput = {
    date: { gte: from, lte: to },
    employee: { AND: [employeeScope(actor), ...(query.departmentId ? [{ departmentId: query.departmentId }] : [])] },
  };

  const [records, grouped] = await Promise.all([
    prisma.attendance.findMany({ where, include, orderBy: { date: 'asc' } }),
    prisma.attendance.groupBy({ by: ['status'], where, _count: { _all: true } }),
  ]);

  const byStatus = { PRESENT: 0, LATE: 0, HALF_DAY: 0, ABSENT: 0 } as Record<string, number>;
  for (const row of grouped) byStatus[row.status] = row._count._all;

  const byEmployeeMap = new Map<string, { employeeId: string; name: string; days: number; late: number; minutes: number }>();
  for (const record of records) {
    const key = record.employeeId;
    const entry = byEmployeeMap.get(key) ?? {
      employeeId: key,
      name: `${record.employee.firstName} ${record.employee.lastName}`,
      days: 0,
      late: 0,
      minutes: 0,
    };
    entry.days += 1;
    entry.late += record.status === 'LATE' ? 1 : 0;
    entry.minutes += record.workingMinutes ?? 0;
    byEmployeeMap.set(key, entry);
  }

  return {
    period: { from, to, days: daysBetween(from, to) },
    summary: { totalRecords: records.length, ...byStatus },
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    byEmployee: [...byEmployeeMap.values()].sort((a, b) => b.days - a.days),
    records: records.map(toDto),
  };
}
