import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';
import { api, DEMO_PASSWORD, daysFromNow, login, uniqueEmail } from './helpers.js';

describe.sequential('Authorization and row scope', () => {
  let employeeAuthorization = '';
  let employeeId = '';
  let adminEmployeeId = '';
  let inactiveUserId = '';
  const inactiveEmail = uniqueEmail('inactive-user');

  beforeAll(async () => {
    const employee = await login('employee@hrms.com');
    employeeAuthorization = employee.authorization;
    employeeId = employee.user.employeeId!;

    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@hrms.com' },
      include: { employee: true },
    });
    adminEmployeeId = admin.employeeId!;

    const inactive = await prisma.user.create({
      data: {
        email: inactiveEmail,
        passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
        role: 'EMPLOYEE',
        isActive: false,
      },
    });
    inactiveUserId = inactive.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: inactiveUserId } });
  });

  const employeePayload = () => ({
    employeeId: `AUTH-${Date.now().toString(36)}`,
    firstName: 'Unauthorized',
    lastName: 'Attempt',
    email: uniqueEmail('unauthorized-create'),
    designation: 'Test Engineer',
    joiningDate: `${daysFromNow(-10)}T09:00:00.000Z`,
    employmentType: 'FULL_TIME',
  });

  it('forbids an employee from reading the employee list', async () => {
    const response = await api().get('/api/employees').set('Authorization', employeeAuthorization);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('applies row scope to attendance and leave queries', async () => {
    const own = await api()
      .get('/api/attendance')
      .query({ employeeId })
      .set('Authorization', employeeAuthorization);
    expect(own.status).toBe(200);
    for (const row of own.body.data) expect(row.employeeId).toBe(employeeId);

    for (const endpoint of ['/api/attendance', '/api/leaves']) {
      const other = await api()
        .get(endpoint)
        .query({ employeeId: adminEmployeeId })
        .set('Authorization', employeeAuthorization);
      expect(other.status, endpoint).toBe(403);
    }
  });

  it('forbids reading another employee record', async () => {
    const response = await api()
      .get(`/api/employees/${adminEmployeeId}`)
      .set('Authorization', employeeAuthorization);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('forbids an employee from creating an employee', async () => {
    const response = await api()
      .post('/api/employees')
      .set('Authorization', employeeAuthorization)
      .send(employeePayload());

    expect(response.status).toBe(403);
  });

  it('forbids an employee from creating or reading departments', async () => {
    const create = await api()
      .post('/api/departments')
      .set('Authorization', employeeAuthorization)
      .send({ code: `AUTH${Date.now().toString(36)}`.slice(0, 50), name: 'Unauthorized Department' });
    const list = await api().get('/api/departments').set('Authorization', employeeAuthorization);

    expect(create.status).toBe(403);
    expect(list.status).toBe(403);
  });

  it('forbids an employee from reading reports', async () => {
    const response = await api().get('/api/reports/employees').set('Authorization', employeeAuthorization);
    expect(response.status).toBe(403);
  });

  it('returns 401 when the bearer token is missing', async () => {
    const endpoints = ['/api/auth/me', '/api/employees', '/api/dashboard', '/api/leaves'];
    for (const endpoint of endpoints) {
      const response = await api().get(endpoint);
      expect(response.status, endpoint).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('returns 401 for a malformed bearer token', async () => {
    const response = await api().get('/api/employees').set('Authorization', 'Bearer not-a-real-jwt');
    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid authentication token');
  });

  it('returns 401 for a token signed with the wrong secret', async () => {
    const token = jwt.sign(
      { sub: adminEmployeeId, email: 'admin@hrms.com', role: 'SUPER_ADMIN', employeeId: adminEmployeeId, departmentId: null },
      'an-incorrect-signing-secret-for-tests',
      { expiresIn: '1h' },
    );
    const response = await api().get('/api/employees').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
  });

  it('returns 401 for a token belonging to an inactive user', async () => {
    const token = jwt.sign(
      { sub: inactiveUserId, email: inactiveEmail, role: 'EMPLOYEE', employeeId: null, departmentId: null },
      env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    const response = await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/inactive or no longer exists/);
  });

  it('rejects a non-bearer authorization scheme', async () => {
    const response = await api().get('/api/employees').set('Authorization', 'Basic abc123');
    expect(response.status).toBe(401);
  });
});
