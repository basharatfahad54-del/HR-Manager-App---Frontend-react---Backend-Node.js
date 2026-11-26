import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

async function start() {
  try {
    await prisma.$connect();
    app.listen(env.PORT, () => {
      console.log(`HRMS API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

async function shutdown() {
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

void start();
