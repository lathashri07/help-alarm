import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './src/testing/env.js';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.int.test.js'],
    globalSetup: ['./src/testing/global-setup.js'],
    fileParallelism: false, // every file shares one database, so run files one at a time
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-test',
      CORS_ORIGIN: 'http://localhost:5173',
    },
  },
});
