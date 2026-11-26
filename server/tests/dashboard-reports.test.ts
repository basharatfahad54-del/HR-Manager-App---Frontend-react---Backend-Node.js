import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { api, daysFromNow, login } from './helpers.js';

describe.sequential('Dashboard and reports', () => {
  let adminAuthorization = '';
  let employeeAuthorization = '';

  beforeAll(async () => {
    adminAuthorization = (await login('admin@hrms.com')).authorization;
    employeeAuthorization = (await login('employee@hrms.com')).authorization;
  });

  it('returns real seeded counts from the dashboard', async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalEmployees, activeEmployees, inactiveEmployees, onLeave, departments, pendingLeaves, todayAttendance, approvedToday] =
      await Promise.all([
        prisma.employee.count(),
        prisma.employee.count({ where: { status: 'ACTIVE' } }),
        prisma.employee.count({ where: { status: 'INACTIVE' } }),
        prisma.employee.count({ where: { status: 'ON_LEAVE' } }),
        prisma.department.count(),
        prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
        prisma.attendance.count({ where: { date: today } }),
        prisma.leaveRequest.count({
          where: { status: 'APPROVED', startDate: { lte: today }, endDate: { gte: today } },
        }),
      ]);
    const newEmployees = await prisma.employee.count({ where: { joiningDate: { gte: thirtyDaysAgo } } });

    const response = await api().get('/api/dashboard').set('Authorization', adminAuthorization);

    expect(response.status).toBe(200);
    expect(response.body.data.stats).toMatchObject({
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      totalDepartments: departments,
      newEmployees,
      pendingLeaves,
      todayAttendance,
      employeesOnLeave: onLeave + approvedToday,
    });
    expect(response.body.data.growth).toHaveLength(6);
    expect(Array.isArray(response.body.data.recentActivities)).toBe(true);
    expect(
      response.body.data.departmentStats.reduce((sum: number, row: { count: number }) => sum + row.count, 0),
    ).toBe(totalEmployees);
  });

  it('scopes the dashboard for an employee', async () => {
    const response = await api().get('/api/dashboard').set('Authorization', employeeAuthorization);

    expect(response.status).toBe(200);
    expect(response.body.data.stats.totalEmployees).toBe(1);
    expect(response.body.data.stats.totalDepartments).toBe(1);
    expect(response.body.data.departmentStats).toHaveLength(1);
  });

  it('returns the employee distribution report', async () => {
    const response = await api().get('/api/reports/employees').set('Authorization', adminAuthorization);

    expect(response.status).toBe(200);
    const data = response.body.data;
    for (const section of ['byDepartment', 'byStatus', 'byEmploymentType', 'byGender']) {
      expect(Array.isArray(data[section])).toBe(true);
    }
    expect(data.byDepartment.reduce((sum: number, row: { count: number }) => sum + row.count, 0)).toBe(
      await prisma.employee.count(),
    );
  });

  it('returns the department distribution report', async () => {
    const response = await api().get('/api/reports/departments').set('Authorization', adminAuthorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Engineering', code: 'DEP-ENG' })]),
    );
  });

  it('returns attendance and leave reports over the seeded period', async () => {
    const query = { fromDate: daysFromNow(-60), toDate: daysFromNow(1) };
    const attendance = await api()
      .get('/api/reports/attendance')
      .query(query)
      .set('Authorization', adminAuthorization);
    const leaves = await api().get('/api/reports/leaves').query(query).set('Authorization', adminAuthorization);

    expect(attendance.status).toBe(200);
    expect(attendance.body.data.summary.totalRecords).toBeGreaterThan(0);
    expect(attendance.body.data.records.length).toBe(attendance.body.data.summary.totalRecords);
    expect(leaves.status).toBe(200);
    expect(leaves.body.data.summary.totalRequests).toBeGreaterThan(0);
    expect(leaves.body.data.requests.length).toBe(leaves.body.data.summary.totalRequests);
  });

  it('returns the joining report with real employee rows', async () => {
    const query = { fromDate: daysFromNow(-2000), toDate: daysFromNow(1) };
    const expected = await prisma.employee.count({
      where: { joiningDate: { gte: new Date(`${query.fromDate}T00:00:00.000Z`), lte: new Date(`${query.toDate}T23:59:59.999Z`) } },
    });
    const response = await api().get('/api/reports/joining').query(query).set('Authorization', adminAuthorization);

    expect(response.status).toBe(200);
    expect(response.body.data.totalJoined).toBe(expected);
    expect(response.body.data.employees).toHaveLength(expected);
    expect(response.body.data.employees[0]).toHaveProperty('email');
  });

  it('exports a CSV report', async () => {
    const response = await api()
      .get('/api/reports/employees')
      .query({ format: 'csv' })
      .set('Authorization', adminAuthorization);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/csv/);
    expect(response.headers['content-disposition']).toMatch(/attachment; filename="employees-report-/);
    expect(response.text).toContain('section,name,count');
    expect(response.text).toContain('byDepartment');
    expect(response.text.split('\r\n').length).toBeGreaterThan(1);
  });

  it('rejects an unknown report type', async () => {
    const response = await api().get('/api/reports/unknown').set('Authorization', adminAuthorization);
    expect(response.status).toBe(400);
  });
});
