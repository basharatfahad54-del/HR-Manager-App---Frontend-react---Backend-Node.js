import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { api, daysFromNow, login } from './helpers.js';

describe.sequential('Attendance check-in / check-out', () => {
  let authorization = '';
  let employeeId = '';
  const date = daysFromNow(-300); // Outside the 45-day seeded attendance window.

  beforeAll(async () => {
    const session = await login('employee@hrms.com');
    authorization = session.authorization;
    employeeId = session.user.employeeId!;
  });

  afterAll(async () => {
    await prisma.attendance.deleteMany({ where: { employeeId, date: new Date(`${date}T00:00:00.000Z`) } });
  });

  it('records a check-in', async () => {
    const response = await api()
      .post('/api/attendance/check-in')
      .set('Authorization', authorization)
      .send({ date, checkIn: `${date}T09:00:00.000Z`, notes: 'Automated test check-in' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      employeeId,
      status: 'PRESENT',
      notes: 'Automated test check-in',
      checkOut: null,
    });
    expect(response.body.data.checkIn).not.toBeNull();
  });

  it('rejects a second check-in before checking out', async () => {
    const response = await api()
      .post('/api/attendance/check-in')
      .set('Authorization', authorization)
      .send({ date, checkIn: `${date}T10:00:00.000Z` });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/Already checked in/);
  });

  it('lists the check-in for the employee', async () => {
    const response = await api()
      .get('/api/attendance')
      .query({ fromDate: date, toDate: date })
      .set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data.some((row: { date: string }) => row.date.startsWith(date))).toBe(true);
    for (const row of response.body.data) expect(row.employeeId).toBe(employeeId);
  });

  it('records a check-out and computes working minutes', async () => {
    const response = await api()
      .post('/api/attendance/check-out')
      .set('Authorization', authorization)
      .send({ date, checkOut: `${date}T18:00:00.000Z` });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      employeeId,
      workingMinutes: 540,
      status: 'PRESENT',
    });
    expect(response.body.data.checkOut).not.toBeNull();
  });

  it('rejects a duplicate check-out', async () => {
    const response = await api()
      .post('/api/attendance/check-out')
      .set('Authorization', authorization)
      .send({ date, checkOut: `${date}T19:00:00.000Z` });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/Already checked out/);
  });

  it('rejects a check-out without a check-in', async () => {
    const otherDate = daysFromNow(-301);
    const response = await api()
      .post('/api/attendance/check-out')
      .set('Authorization', authorization)
      .send({ date: otherDate, checkOut: `${otherDate}T18:00:00.000Z` });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('No check-in found for this date');
  });
});
