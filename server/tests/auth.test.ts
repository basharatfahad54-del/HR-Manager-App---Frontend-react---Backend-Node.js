import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import request from 'supertest';
import { api, DEMO_PASSWORD, login, uniqueEmail } from './helpers.js';

describe.sequential('Auth API', () => {
  const email = uniqueEmail('auth-flow');
  let userId = '';
  let resetToken = '';
  let activeAuthorization = '';
  let registeredUserId = '';
  let registeredEmployeeId = '';

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10), role: 'EMPLOYEE', isActive: true },
    });
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.passwordReset.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    if (registeredUserId) await prisma.user.deleteMany({ where: { id: registeredUserId } });
    if (registeredEmployeeId) await prisma.employee.deleteMany({ where: { id: registeredEmployeeId } });
  });

  it('logs in with seeded demo credentials', async () => {
    const response = await api().post('/api/auth/login').send({ email: 'admin@hrms.com', password: DEMO_PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Signed in successfully');
    expect(response.body.data.user.email).toBe('admin@hrms.com');
    expect(response.body.data.user.role).toBe('SUPER_ADMIN');
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password with 401', async () => {
    const response = await api()
      .post('/api/auth/login')
      .send({ email: 'admin@hrms.com', password: 'WrongPassword@123' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an invalid email with a validation error', async () => {
    const response = await api().post('/api/auth/login').send({ email: 'not-an-email', password: DEMO_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.fieldErrors.email).toBeDefined();
  });

  it('returns the current user from /auth/me with a bearer token', async () => {
    const session = await login('hr@hrms.com');
    const response = await api().get('/api/auth/me').set('Authorization', session.authorization);

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe('hr@hrms.com');
    expect(response.body.data.role).toBe('HR_MANAGER');
    expect(response.body.data.permissions).toContain('employee:read');
  });

  it('requires a token for /auth/me', async () => {
    const response = await api().get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns a devToken from forgot-password', async () => {
    const response = await api().post('/api/auth/forgot-password').send({ email });

    expect(response.status).toBe(200);
    expect(response.body.data.devToken).toEqual(expect.any(String));
    resetToken = response.body.data.devToken;
  });

  it('does not disclose accounts for unknown emails', async () => {
    const response = await api().post('/api/auth/forgot-password').send({ email: uniqueEmail('unknown') });

    expect(response.status).toBe(200);
    expect(response.body.data.devToken).toBeUndefined();
    expect(response.body.data.message).toMatch(/If the account exists/);
  });

  it('resets the password with the token from forgot-password', async () => {
    expect(resetToken).not.toBe('');
    const response = await api()
      .post('/api/auth/reset-password')
      .send({ token: resetToken, password: 'Reset@123' });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ reset: true });

    const signedIn = await api().post('/api/auth/login').send({ email, password: 'Reset@123' });
    expect(signedIn.status).toBe(200);
    activeAuthorization = `Bearer ${signedIn.body.data.token}`;
  });

  it('refuses to reuse a consumed reset token', async () => {
    const response = await api()
      .post('/api/auth/reset-password')
      .send({ token: resetToken, password: 'Another@123' });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/invalid or has expired/);
  });

  it('changes the password for an authenticated user', async () => {
    expect(activeAuthorization).not.toBe('');
    const response = await api()
      .post('/api/auth/change-password')
      .set('Authorization', activeAuthorization)
      .send({ currentPassword: 'Reset@123', newPassword: 'Changed@123' });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ changed: true });

    const oldPassword = await api().post('/api/auth/login').send({ email, password: 'Reset@123' });
    expect(oldPassword.status).toBe(401);
    const newPassword = await login(email, 'Changed@123');
    expect(newPassword.user.email).toBe(email);
  });

  it('rejects a change-password request with the wrong current password', async () => {
    const session = await login(email, 'Changed@123');
    const response = await api()
      .post('/api/auth/change-password')
      .set('Authorization', session.authorization)
      .send({ currentPassword: 'DefinitelyWrong@123', newPassword: 'Another@123' });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Current password is incorrect');
  });

  it('logs out an authenticated user', async () => {
    const session = await login(email, 'Changed@123');
    const response = await api().post('/api/auth/logout').set('Authorization', session.authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ signedOut: true });
  });

  it('issues a read-only guest session for public browsing', async () => {
    const guest = await api().post('/api/auth/guest');
    expect(guest.status).toBe(200);
    expect(guest.body.data.user.email).toBe('hr@hrms.com');
    expect(guest.body.data.user.permissions).toContain('employee:read');

    const authorization = `Bearer ${guest.body.data.token}`;
    const dashboard = await api().get('/api/dashboard').set('Authorization', authorization);
    expect(dashboard.status).toBe(200);

    const mutation = await api()
      .post('/api/employees')
      .set('Authorization', authorization)
      .send({
        firstName: 'Guest',
        lastName: 'Blocked',
        email: uniqueEmail('guest-write'),
        designation: 'Tester',
        joiningDate: '2024-01-01',
        employmentType: 'FULL_TIME',
        status: 'ACTIVE',
      });
    expect(mutation.status).toBe(403);
    expect(mutation.body.error.message).toMatch(/sign in/i);
  });

  it('registers a new demo account and signs it in', async () => {
    const email = uniqueEmail('signup');
    const response = await api().post('/api/auth/register').send({
      email,
      password: 'Welcome@123',
      fullName: 'New Demo User',
      role: 'EMPLOYEE',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.user.email).toBe(email);
    expect(response.body.data.user.role).toBe('EMPLOYEE');
    expect(response.body.data.token).toEqual(expect.any(String));

    const created = await prisma.user.findUnique({ where: { email }, include: { employee: true } });
    registeredUserId = created?.id ?? '';
    registeredEmployeeId = created?.employee?.id ?? '';
    expect(created?.employee?.firstName).toBe('New');
    expect(created?.employee?.lastName).toBe('Demo User');

    const signedIn = await api().post('/api/auth/login').send({ email, password: 'Welcome@123' });
    expect(signedIn.status).toBe(200);
  });

  it('rejects duplicate signup emails with 409', async () => {
    const response = await api().post('/api/auth/register').send({
      email: 'hr@hrms.com',
      password: 'Welcome@123',
      fullName: 'Duplicate User',
      role: 'EMPLOYEE',
    });
    expect(response.status).toBe(409);
  });

  it('exposes the health endpoint without authentication', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe('connected');
  });
});
