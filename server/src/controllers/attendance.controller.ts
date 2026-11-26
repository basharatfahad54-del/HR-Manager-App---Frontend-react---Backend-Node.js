import * as attendanceService from '../services/attendance.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import {
  attendanceListSchema,
  attendanceReportSchema,
  checkInSchema,
  checkOutSchema,
} from '../validators/attendance.js';

export const checkIn = asyncHandler(async (req, res) => {
  const input = checkInSchema.parse(req.body ?? {});
  ok(res, await attendanceService.checkIn(input, req.user!), { message: 'Check-in recorded' });
});

export const checkOut = asyncHandler(async (req, res) => {
  const input = checkOutSchema.parse(req.body ?? {});
  ok(res, await attendanceService.checkOut(input, req.user!), { message: 'Check-out recorded' });
});

export const list = asyncHandler(async (req, res) => {
  const query = attendanceListSchema.parse(req.query);
  const result = await attendanceService.listAttendance(query, req.user!);
  ok(res, result.items, { meta: result.meta });
});

export const report = asyncHandler(async (req, res) => {
  const query = attendanceReportSchema.parse(req.query);
  ok(res, await attendanceService.attendanceReport(query, req.user!));
});
