import request from 'supertest';
import { app } from '../src/app.js';

export const DEMO_PASSWORD = 'Demo@123';
export const api = () => request(app);

export type Session = {
  token: string;
  authorization: string;
  user: {
    id: string;
    email: string;
    role: string;
    employeeId: string | null;
    departmentId: string | null;
  };
};

/** Log in through the public API and return a ready-to-use Authorization header. */
export async function login(email: string, password = DEMO_PASSWORD): Promise<Session> {
  const response = await api().post('/api/auth/login').send({ email, password }).expect(200);
  const data = response.body.data as { token: string; user: Session['user'] };
  return {
    token: data.token,
    authorization: `Bearer ${data.token}`,
    user: data.user,
  };
}

export function authorization(token: string): string {
  return `Bearer ${token}`;
}

let counter = 0;
export function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function uniqueEmail(prefix: string): string {
  return `${unique(prefix)}@example.test`;
}

/** UTC date-only string, safe for the ISO datetime validators and SQLite date fields. */
export function dateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function daysFromNow(days: number): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return dateOnly(date);
}

/** Move forward to the next Monday-Friday so leave day counts stay predictable. */
export function weekdayFromNow(days: number): string {
  const date = new Date(`${daysFromNow(days)}T00:00:00.000Z`);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return dateOnly(date);
}
