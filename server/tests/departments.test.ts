import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { api, login, unique } from './helpers.js';

describe.sequential('Department CRUD API', () => {
  let authorization = '';
  const code = unique('TSTDEP').slice(0, 50);
  const name = `Test Department ${code}`;
  let departmentId = '';

  beforeAll(async () => {
    authorization = (await login('hr@hrms.com')).authorization;
    const response = await api()
      .post('/api/departments')
      .set('Authorization', authorization)
      .send({ code, name, description: 'Created by automated tests' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ code, name, employeeCount: 0 });
    departmentId = response.body.data.id;
  });

  afterAll(async () => {
    await prisma.department.deleteMany({ where: { id: departmentId } });
  });

  it('lists departments with pagination metadata', async () => {
    const response = await api()
      .get('/api/departments')
      .query({ page: 1, limit: 3 })
      .set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeLessThanOrEqual(3);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 3 });
    expect(response.body.meta.total).toBeGreaterThanOrEqual(5);
    expect(response.body.data[0]).toHaveProperty('employeeCount');
  });

  it('searches departments by name or code', async () => {
    const response = await api().get('/api/departments').query({ q: code }).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ id: departmentId, code, name });
  });

  it('returns department options', async () => {
    const response = await api().get('/api/departments/options').set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: departmentId, code, name })]),
    );
  });

  it('returns department details including employees', async () => {
    const response = await api().get(`/api/departments/${departmentId}`).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: departmentId, code, name });
    expect(Array.isArray(response.body.data.employees)).toBe(true);
    expect(response.body.data.employees).toHaveLength(0);
  });

  it('returns 404 for an unknown department', async () => {
    const response = await api().get('/api/departments/does-not-exist').set('Authorization', authorization);
    expect(response.status).toBe(404);
  });

  it('updates a department', async () => {
    const response = await api()
      .patch(`/api/departments/${departmentId}`)
      .set('Authorization', authorization)
      .send({ name: `${name} Updated`, description: 'Updated by automated tests' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: departmentId,
      name: `${name} Updated`,
      description: 'Updated by automated tests',
    });
  });

  it('rejects a duplicate department code', async () => {
    const response = await api()
      .post('/api/departments')
      .set('Authorization', authorization)
      .send({ code, name: `Another ${name}` });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toMatch(/CONFLICT|DUPLICATE_VALUE/);
  });

  it('rejects an invalid department payload', async () => {
    const response = await api()
      .post('/api/departments')
      .set('Authorization', authorization)
      .send({ name: 'A' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('deletes a department', async () => {
    const response = await api().delete(`/api/departments/${departmentId}`).set('Authorization', authorization);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ deleted: true });

    const missing = await api().get(`/api/departments/${departmentId}`).set('Authorization', authorization);
    expect(missing.status).toBe(404);
  });
});
