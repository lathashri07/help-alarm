import { getDb } from '../platform/index.js';

/** Empties every table (not the migration history) so each test starts clean. */
export async function resetDb() {
  const db = getDb();
  const [{ name }] = await db.$queryRaw`SELECT current_database() AS name`;
  if (!name.endsWith('_test')) {
    throw new Error(`resetDb refused: "${name}" is not a test database.`);
  }
  const tables = await db.$queryRaw`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"${t.tablename}"`).join(', ');
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}
