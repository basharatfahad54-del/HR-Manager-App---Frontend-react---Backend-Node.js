import { buildReport } from '../services/report.service.js';
import { toCsv } from '../utils/csv.js';
import { asyncHandler, ok } from '../utils/http.js';
import { reportQuerySchema, reportTypeSchema } from '../validators/report.js';

type Row = Record<string, unknown>;

function flatten(type: string, data: unknown): Row[] {
  if (Array.isArray(data)) return data as Row[];
  if (!data || typeof data !== 'object') return [];
  const report = data as Record<string, unknown>;

  if (type === 'attendance') {
    return ((report.records as Row[]) ?? []).map((row) => ({
      employee: row.employeeName,
      employeeId: row.employeeCode,
      date: row.date,
      checkIn: row.checkIn,
      checkOut: row.checkOut,
      status: row.status,
      workingMinutes: row.workingMinutes,
    }));
  }
  if (type === 'leaves') {
    return ((report.requests as Row[]) ?? []).map((row) => ({
      employee: row.employeeName,
      employeeId: row.employeeCode,
      type: row.type,
      startDate: row.startDate,
      endDate: row.endDate,
      days: row.days,
      status: row.status,
      reason: row.reason,
    }));
  }
  if (type === 'joining') {
    return ((report.employees as Row[]) ?? []).map((row) => ({
      employeeId: row.employeeId,
      name: row.name,
      email: row.email,
      designation: row.designation,
      department: row.department,
      joiningDate: row.joiningDate,
    }));
  }
  if (type === 'employees') {
    const rows: Row[] = [];
    for (const section of ['byDepartment', 'byStatus', 'byEmploymentType', 'byGender']) {
      for (const item of (report[section] as Row[]) ?? []) {
        rows.push({ section, name: item.name, count: item.count });
      }
    }
    return rows;
  }
  return [];
}

export const get = asyncHandler(async (req, res) => {
  const type = reportTypeSchema.parse(String(req.params.type));
  const query = reportQuerySchema.parse(req.query);
  const data = await buildReport(type, query, req.user!);

  if (query.format === 'csv') {
    const rows = flatten(type, data);
    const csv = toCsv(rows);
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.type('text/csv').send(csv);
    return;
  }

  ok(res, data);
});
