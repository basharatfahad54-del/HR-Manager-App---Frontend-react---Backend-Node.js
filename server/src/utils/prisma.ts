import { env } from '../config/env.js';

/**
 * Prisma's SQLite client (used by the test suite) does not accept `mode` on
 * string filters. SQLite's LIKE is already case-insensitive for ASCII text,
 * so only add the explicit mode when running against PostgreSQL.
 */
export function caseInsensitiveContains(value: string) {
  return env.NODE_ENV === 'test'
    ? { contains: value }
    : ({ contains: value, mode: 'insensitive' } as const);
}
