/** The integration-test database. CI overrides it with TEST_DATABASE_URL. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://helpalarm:helpalarm@localhost:5433/helpalarm_test';
