import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

const testGlobals = {
  describe: 'readonly',
  it: 'readonly',
  test: 'readonly',
  expect: 'readonly',
  vi: 'readonly',
  beforeAll: 'readonly',
  afterAll: 'readonly',
  beforeEach: 'readonly',
  afterEach: 'readonly',
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/dev-dist/**',
      '**/coverage/**',
      'legacy/**',
      'apps/api/prisma/migrations/**',
    ],
  },
  js.configs.recommended,
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  // Backend: Node
  {
    files: ['apps/api/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  // Config files written in CommonJS (for example .dependency-cruiser.cjs)
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  // Frontend: browser + React
  {
    files: ['apps/web/**/*.{js,jsx}'],
    ...react.configs.flat.recommended,
    languageOptions: {
      ...react.configs.flat.recommended.languageOptions,
      globals: globals.browser,
    },
    plugins: { react, 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/prop-types': 'off',
    },
  },
  // Web tooling files run in Node, not the browser
  {
    files: ['apps/web/*.config.js'],
    languageOptions: { globals: globals.node },
  },
  // Tests: describe / it / expect are globals
  {
    files: ['**/*.test.{js,jsx}'],
    languageOptions: { globals: testGlobals },
  },
  // Must be last: turns off rules that fight with Prettier
  prettier,
];
