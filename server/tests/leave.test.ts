import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { api, dateOnly, login, weekdayFromNow } from './helpers.js';

function plusDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateOnly(date);
}

describe.sequential('Leave API', () => {
  let employeeAuthorization = '';
  let hrAuthorization = '';
  let managerAuthorization = '';
  let employeeId = '';
  let henryId = '';
  const createdLeaveIds: string[] = [];
  let annualBalanceId = '';
  let annualBalanceUsed = 0;

  const approveStart = weekdayFromNow(10);
  const approveEnd = plusDays(approveStart, 1);
  const rejectStart = weekdayFromNow(20);
  const rejectEnd = plusDays(rejectStart, 1);
  const excessiveStart = weekdayFromNow(25);
  const excessiveEnd = plusDays(excessiveStart, 60);
  const outsideStart = weekdayFromNow(35);
  const outsideEnd = plusDays(outsideStart, 1);
  let pendingApprovalId = '';

  beforeAll(async () => {
    const employee = await login('employee@hrms.com');
    employeeAuthorization = employee.authorization;
    employeeId = employee.user.employeeId!;
    hrAuthorization = (await login('hr@hrms.com')).authorization;
    managerAuthorization = (await login('manager@hrms.com')).authorization;

    const henry = await prisma.employee.findUniqueOrThrow({ where: { email: 'henry.clark@hrms.com' } });
    henryId = henry.id;

    const balance = await prisma.leaveBalance.findUnique({
      where: {
        employeeId_year_type: { employeeId, year: new Date().getFullYear(), type: 'ANNUAL' },
      },
    });
    if (balance) {
      annualBalanceId = balance.id;
      annualBalanceUsed = balance.used;
    }
  });

  afterAll(async () => {
    if (createdLeaveIds.length) {
      await prisma.leaveRequest.deleteMany({ where: { id: { in: createdLeaveIds } } });
    }
    if (annualBalanceId) {
      await prisma.leaveBalance.update({ where: { id: annualBalanceId }, data: { used: annualBalanceUsed } });
    }
  });

  it('returns leave balances for the authenticated employee', async () => {
    const response = await api().get('/api/leaves/balances').set('Authorization', employeeAuthorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data.map((balance: { type: string }) => balance.type).sort()).toEqual([
      'ANNUAL',
      'CASUAL',
      'SICK',
    ]);
    for (const balance of response.body.data) {
      expect(balance.employeeId).toBe(employeeId);
      expect(balance.remaining).toBe(balance.total - balance.used);
    }
  });

  it('lists leave requests with pagination and filters', async () => {
    const response = await api()
      .get('/api/leaves')
      .query({ employeeId, status: 'PENDING', limit: 100, sort: 'startDate', order: 'asc' })
      .set('Authorization', employeeAuthorization);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.meta.page).toBe(1);
    for (const leave of response.body.data) {
      expect(leave.employeeId).toBe(employeeId);
      expect(leave.status).toBe('PENDING');
    }
  });

  it('lets an employee apply for leave', async () => {
    const response = await api()
      .post('/api/leaves')
      .set('Authorization', employeeAuthorization)
      .send({ type: 'ANNUAL', startDate: approveStart, endDate: approveEnd, reason: 'Automated test leave' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      employeeId,
      type: 'ANNUAL',
      status: 'PENDING',
      employeeCode: 'EMP-010',
    });
    expect(response.body.data.days).toBeGreaterThanOrEqual(1);
    pendingApprovalId = response.body.data.id;
    createdLeaveIds.push(pendingApprovalId);
  });

  it('rejects overlapping pending leave requests', async () => {
    const response = await api()
      .post('/api/leaves')
      .set('Authorization', employeeAuthorization)
      .send({ type: 'ANNUAL', startDate: approveStart, endDate: approveEnd, reason: 'Duplicate test leave' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/overlaps/);
  });

  it('rejects leave exceeding the available balance', async () => {
    const response = await api()
      .post('/api/leaves')
      .set('Authorization', employeeAuthorization)
      .send({ type: 'ANNUAL', startDate: excessiveStart, endDate: excessiveEnd, reason: 'Too many days off' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/Insufficient leave balance/);
  });

  it('does not allow an employee to approve leave', async () => {
    const response = await api()
      .patch(`/api/leaves/${pendingApprovalId}/review`)
      .set('Authorization', employeeAuthorization)
      .send({ status: 'APPROVED' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets HR approve leave and consume the balance', async () => {
    const response = await api()
      .patch(`/api/leaves/${pendingApprovalId}/review`)
      .set('Authorization', hrAuthorization)
      .send({ status: 'APPROVED', note: 'Approved by automated test' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: pendingApprovalId,
      status: 'APPROVED',
      reviewNote: 'Approved by automated test',
      reviewerEmail: 'hr@hrms.com',
    });

    const balance = await prisma.leaveBalance.findUniqueOrThrow({
      where: { employeeId_year_type: { employeeId, year: new Date(approveStart).getFullYear(), type: 'ANNUAL' } },
    });
    expect(balance.used).toBe(annualBalanceUsed + response.body.data.days);
  });

  it('lets HR reject a different leave request', async () => {
    const created = await api()
      .post('/api/leaves')
      .set('Authorization', employeeAuthorization)
      .send({ type: 'CASUAL', startDate: rejectStart, endDate: rejectEnd, reason: 'Planned personal time' });

    expect(created.status).toBe(201);
    createdLeaveIds.push(created.body.data.id);

    const response = await api()
      .patch(`/api/leaves/${created.body.data.id}/review`)
      .set('Authorization', hrAuthorization)
      .send({ status: 'REJECTED', note: 'Rejected by automated test' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: created.body.data.id, status: 'REJECTED' });
  });

  it('prevents a department manager from approving a request outside their department', async () => {
    // HR files on behalf of a Finance employee; an Engineering manager must not
    // be able to review it even though they hold LEAVE_APPROVE.
    const created = await api()
      .post('/api/leaves')
      .set('Authorization', hrAuthorization)
      .send({ employeeId: henryId, type: 'ANNUAL', startDate: outsideStart, endDate: outsideEnd, reason: 'Finance leave' });

    expect(created.status).toBe(201);
    createdLeaveIds.push(created.body.data.id);

    const response = await api()
      .patch(`/api/leaves/${created.body.data.id}/review`)
      .set('Authorization', managerAuthorization)
      .send({ status: 'APPROVED' });

    expect(response.status).toBe(403);
    expect(response.body.error.message).toMatch(/own department/);

    const cancelled = await api()
      .patch(`/api/leaves/${created.body.data.id}/cancel`)
      .set('Authorization', hrAuthorization);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('CANCELLED');
  });

  it('refuses to review a leave that is no longer pending', async () => {
    const response = await api()
      .patch(`/api/leaves/${pendingApprovalId}/review`)
      .set('Authorization', hrAuthorization)
      .send({ status: 'REJECTED' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/Only pending/);
  });
});
