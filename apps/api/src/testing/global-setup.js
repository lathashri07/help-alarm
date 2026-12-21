import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TEST_DATABASE_URL } from './env.js';

export default function setup() {
  const dbName = new URL(TEST_DATABASE_URL).pathname.slice(1);
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `Refusing to run: "${dbName}" is not a test database (name must end in _test).`,
    );
  }
  // Build the test database from the real migrations, exactly like production will.
  execSync('npx prisma migrate deploy', {
    cwd: fileURLToPath(new URL('../../', import.meta.url)), // apps/api
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
}
