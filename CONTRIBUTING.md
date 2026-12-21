# Contributing

## Branches

| Branch                                    | Purpose                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------- |
| `main`                                    | Released code, always deployable. Changed only by a release PR from `develop` |
| `develop`                                 | The default branch. Finished work gathers here                                |
| `feature/*`, `fix/*`, `chore/*`, `docs/*` | Short-lived branches. Start from `develop`, return to it by PR                |

## The routine

1. `git checkout develop`, `git pull`, then `git checkout -b feature/short-name`.
2. Make small commits. Pre-commit hooks lint and format the files you commit.
3. Run `npm run check` before you push. It runs the same checks as CI.
4. Push and open a PR. **Read the base branch at the top of the page.** It must be `develop`.
5. Wait for every CI check to go green, then merge.

## How to merge

| PR                       | Merge method     | Why                                                                                           |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------------------- |
| `feature/*` to `develop` | **Squash**       | One clean commit per change                                                                   |
| `develop` to `main`      | **Merge commit** | Keeps the two branches related. Squashing a release makes the next release replay old commits |

The repository settings enforce this. Only a release PR from `develop` may target `main`.

## Commit messages

Use the form `type(scope): what changed`.

Types: `feat`, `fix`, `chore`, `docs`, `style`, `test`, `ci`, `refactor`.

Example: `feat(alerts): add the cancel window`.

## Code rules

- **Module boundaries.** A module imports another module only through its `index.js`, and only the ones it is allowed to call. The table is in the README and in `.dependency-cruiser.cjs`. `npm run depcruise` checks it.
- **Database access.** Only a module's `repository.js` touches that module's tables.
- **Must never be lost means a job.** Anything that must survive a crash (an SMS retry, a cancel window, a Safe-Walk timer) is a pg-boss job, not an in-memory event.
- **Tests.** Tests that need no database call `buildApp()` with fakes. Do not make unit tests depend on a running Postgres.

## Database changes

1. Edit `apps/api/prisma/schema.prisma`.
2. Run `npm run db:migrate -w apps/api -- --name what_changed`.
3. Commit the new folder in `apps/api/prisma/migrations/`.

Rules Prisma cannot express (partial unique indexes, CHECK constraints, triggers) go into a migration created with `--create-only`, with the SQL added by hand. **Never edit a migration that is already merged.** Write a new one.

## Secrets

- Real values live only in `.env` files, which Git ignores.
- Commit `.env.example` files with empty or fake values.
- CI scans the whole history for secrets (gitleaks).
- If a secret is ever committed: rotate it first, then clean the history, then write an incident note. See `docs/incidents/2026-11-database-leak.md`.

## Dependencies

- Dependabot opens weekly update PRs against `develop`.
- CI fails on high-severity advisories in production dependencies (`npm audit`).
- A forced version in `overrides` (root `package.json`) must be explained in `docs/decisions.md`, with a note on when to remove it.

- **Tests.** Unit tests (`*.test.js`) need no database and call `buildApp()` with fakes.
  Integration tests (`*.int.test.js`) use a real PostgreSQL test database; start it with
  `npm run db:up` and `npm run db:test:create`, then run `npm run test:int`. Call
  `resetDb()` in `beforeEach`.
