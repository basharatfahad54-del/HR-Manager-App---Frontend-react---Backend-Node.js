import { existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { uploadDir } from '../src/config/upload.js';
import { api, login } from './helpers.js';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);

const uploadedFiles: string[] = [];

function trackUpload(url: string): string {
  uploadedFiles.push(path.basename(url));
  return url;
}

afterEach(() => {
  while (uploadedFiles.length) {
    const filename = uploadedFiles.pop()!;
    const filePath = path.join(uploadDir, filename);
    if (existsSync(filePath)) unlinkSync(filePath);
  }
});

describe('Photo uploads', () => {
  it('requires authentication', async () => {
    const response = await api()
      .post('/api/uploads/photo')
      .attach('photo', png, { filename: 'avatar.png', contentType: 'image/png' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects non-image files', async () => {
    const session = await login('employee@hrms.com');
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', session.authorization)
      .attach('photo', Buffer.from('not an image'), { filename: 'notes.txt', contentType: 'text/plain' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('rejects files larger than 5 MB', async () => {
    const session = await login('employee@hrms.com');
    const oversized = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', session.authorization)
      .attach('photo', oversized, { filename: 'large.png', contentType: 'image/png' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('FILE_TOO_LARGE');
  });

  it('requires a photo file', async () => {
    const session = await login('employee@hrms.com');
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', session.authorization)
      .field('employeeId', session.user.employeeId ?? '');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });

  it('lets an employee upload their own photo and serves the file', async () => {
    const session = await login('employee@hrms.com');
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', session.authorization)
      .field('employeeId', session.user.employeeId ?? '')
      .attach('photo', png, { filename: 'avatar.png', contentType: 'image/png' });

    expect(response.status).toBe(201);
    const photoUrl = trackUpload(response.body.data.photoUrl);
    expect(photoUrl).toMatch(/^\/uploads\/[0-9a-f-]+\.png$/);

    const profile = await api().get('/api/profile').set('Authorization', session.authorization);
    expect(profile.body.data.photoUrl).toBe(photoUrl);

    const file = await api().get(photoUrl);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toMatch(/image\/png/);
    expect(Buffer.from(file.body)).toEqual(png);
  });

  it('prevents an employee from uploading a photo for someone else', async () => {
    const employee = await login('employee@hrms.com');
    const hr = await login('hr@hrms.com');
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', employee.authorization)
      .field('employeeId', hr.user.employeeId ?? '')
      .attach('photo', png, { filename: 'avatar.png', contentType: 'image/png' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets an HR manager upload a photo for another employee', async () => {
    const hr = await login('hr@hrms.com');
    const employee = await login('employee@hrms.com');
    const response = await api()
      .post('/api/uploads/photo')
      .set('Authorization', hr.authorization)
      .field('employeeId', employee.user.employeeId ?? '')
      .attach('photo', png, { filename: 'avatar.PNG', contentType: 'image/png' });

    expect(response.status).toBe(201);
    const photoUrl = trackUpload(response.body.data.photoUrl);
    expect(photoUrl).toMatch(/\.png$/);

    const profile = await api().get('/api/profile').set('Authorization', employee.authorization);
    expect(profile.body.data.photoUrl).toBe(photoUrl);
  });

  it('returns JSON 404 for a missing upload', async () => {
    const response = await api().get('/uploads/does-not-exist.png');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
