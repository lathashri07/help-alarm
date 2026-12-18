import { PrismaClient } from '@prisma/client';
import { config } from './config.js';

let client;

/** One Prisma client, created on first use. It connects on the first query, not here. */
export function getDb() {
  client ??= new PrismaClient({ datasourceUrl: config.DATABASE_URL });
  return client;
}

/** Run several queries as one all-or-nothing transaction (alert + dispatch job, for example). */
export function withTransaction(fn) {
  return getDb().$transaction(fn);
}

/** For graceful shutdown: let running work finish, then close the connection. */
export async function disconnectDb() {
  if (client) await client.$disconnect();
  client = undefined;
}
