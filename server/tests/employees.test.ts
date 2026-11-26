import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { api, daysFromNow, login, unique, uniqueEmail } from './helpers.js';

describe.sequential('Employee CRUD API', () => {
  let authorization = '';
  let engineeringDepartmentId = '';
  const email = uniqueEmail('employee-crud');
  const employeeCode = unique('TEST-EMP');
  let employeeId = '';

  const payload = () => ({
    employeeId: employeeCode,
    firstName: 'Test',
    lastName: 'Crudperson',
    email,
    phone: '+1-415-555-0199',
    designation: 'Test Engineer',
    joiningDate: `${daysFromNow(-30)}T09:00:00.000Z`,
    employmentType: 'FULL_TIME',
    departmentId: engineeringDepartmentId,
    status: 'ACTIVE',
  });

  beforeAll(async () => {
    authorization = (await login('hr@hrms.com')).authorization;
    const department = await prisma.department.findUniqueOrThrow({ where: { code: 'DEP-ENG' } });
    engineeringDepartmentId = department.id;

    const response = await api().post('/api/employees').set('Authorization', authorization).send(payload());
    expect(response.status).toBe(201);
    expect(response.body.data.email).toBe(email);
    employeeId = response.body.data.id;
  });

  afterAll(async () => {
    await prisma.employee.deleteMany({ where: { email } });
  });

  it('creates an employee with leave balances and a generated employee code', async () => {
    const employee = await prisma.employee.findUniqueOrThrow({
      where: { id: employeeId },
      include: { leaveBalances: true },
    });
    expect(employee.employeeId).toBe(employeeCode);
    expect(employee.email).toBe(email);
    expect(employee.leaveBalances.map((balance) => balance.type).sort()).toEqual(['ANNUAL', 'CASUAL', 'SICK']);
  });

  it('lists employees with pagination metadata', async () => {
    const response = await api()
      .get('/api/employees')
      .query({ page: 1, limit: 5 })
      .set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeLessThanOrEqual(5);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 5 });
    expect(response.body.meta.total).toBeGreaterThanOrEqual(5);
    expect(response.body.meta.totalPages).toBe(Math.ceil(response.body.meta.total / 5));
  });

  it('searches employees by name and email', async () => {
    const response = await api().get('/api/employees').query({ q: 'Crudperson' }).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ id: employeeId, email, fullName: 'Test Crudperson' });
  });

  it('filters employees by department and status', async () => {
    const response = await api()
      .get('/api/employees')
      .query({ departmentId: engineeringDepartmentId, status: 'ACTIVE', limit: 100 })
      .set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    for (const employee of response.body.data) {
      expect(employee.departmentId).toBe(engineeringDepartmentId);
      expect(employee.status).toBe('ACTIVE');
    }
  });

  it('sorts employees by firstName ascending', async () => {
    const response = await api()
      .get('/api/employees')
      .query({ sort: 'firstName', order: 'asc', limit: 100 })
      .set('Authorization', authorization);

    expect(response.status).toBe(200);
    const names = response.body.data.map((employee: { firstName: string }) => employee.firstName);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('returns employee options for dropdowns', async () => {
    const response = await api().get('/api/employees/options').set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data.some((option: { id: string }) => option.id === employeeId)).toBe(true);
    expect(response.body.data[0]).toHaveProperty('fullName');
  });

  it('gets an employee by id with related counts', async () => {
    const response = await api().get(`/api/employees/${employeeId}`).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: employeeId,
      email,
      departmentName: 'Engineering',
      leaveRequests: 0,
      attendanceRecords: 0,
    });
    expect(response.body.data.leaveBalances).toHaveLength(3);
  });

  it('updates an employee', async () => {
    const response = await api()
      .patch(`/api/employees/${employeeId}`)
      .set('Authorization', authorization)
      .send({ designation: 'Senior Test Engineer', phone: '+1-415-555-0188', status: 'ON_LEAVE' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: employeeId,
      designation: 'Senior Test Engineer',
      phone: '+1-415-555-0188',
      status: 'ON_LEAVE',
    });
  });

  it('rejects a duplicate employee email with 409', async () => {
    const response = await api()
      .post('/api/employees')
      .set('Authorization', authorization)
      .send({ ...payload(), employeeId: unique('DUP-EMP') });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toMatch(/CONFLICT|DUPLICATE_VALUE/);
  });

  it('rejects an invalid employee payload with 400', async () => {
    const response = await api()
      .post('/api/employees')
      .set('Authorization', authorization)
      .send({ firstName: 'X', email: 'bad-email' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('deletes an employee through the delete endpoint', async () => {
    const response = await api().delete(`/api/employees/${employeeId}`).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ deleted: true });

    const missing = await api().get(`/api/employees/${employeeId}`).set('Authorization', authorization);
    expect(missing.status).toBe(404);
  });
});
