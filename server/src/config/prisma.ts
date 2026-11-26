import { PrismaClient } from '../generated/prisma/index.js';

const isTest = process.env.NODE_ENV === 'test';
const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure it.');
}
const databaseUrl: string = url;

/**
 * Tests use a generated SQLite client (same models, no native enum types) so
 * the suite can run without a PostgreSQL server. Production and local
 * development always use PostgreSQL.
 *
 * The test client is imported through a variable so TypeScript does not require
 * it to be generated when building for production; `npm test` generates it.
 */
async function createClient(): Promise<PrismaClient> {
  if (isTest) {
    const testClientModulePath = '../generated/prisma-test/index.js';
    const testModule = (await import(testClientModulePath)) as {
      PrismaClient: new (options: { datasources: { db: { url: string } } }) => unknown;
    };
    return new testModule.PrismaClient({ datasources: { db: { url: databaseUrl } } }) as unknown as PrismaClient;
  }

  return new PrismaClient({ datasources: { db: { url: databaseUrl } } });
}

export const prisma = await createClient();
export type PrismaClientType = PrismaClient;
