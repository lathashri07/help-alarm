# Decision log

Short records of why the project is built the way it is. Add a row when a decision changes how the project works. Never delete a row. Mark it replaced and add a new one.

## Architecture (Phase 3)

| #   | Decision                                         | Reason                                                                         | Rejected                              |
| --- | ------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------- |
| D1  | Modular monolith                                 | Solo developer, free-tier hosting, clear boundaries without network complexity | Microservices                         |
| D2  | PostgreSQL with Prisma                           | Relational data, versioned migrations, durable on cloud hosts                  | SQLite (data lost on ephemeral hosts) |
| D3  | pg-boss job queue on Postgres                    | Durable delayed jobs and retries, no extra service to host                     | Redis with BullMQ                     |
| D4  | Short-lived JWT plus rotating refresh token      | Stolen access tokens expire quickly                                            | Long-lived sessions                   |
| D5  | Server-Sent Events (SSE) for live updates        | One-way, simple, works through proxies                                         | WebSockets                            |
| D6  | One tracking and acknowledgment link per contact | Know exactly who responded; revoke one person                                  | One link per alert                    |
| D7  | `SmsProvider` and `PhoneVerifier` interfaces     | Swap Twilio, Firebase or an Indian provider (DLT) without touching alert logic | Calling Twilio directly everywhere    |
| D8  | Leaflet with OpenStreetMap                       | Free; production may need a tile provider                                      | Google Maps (billing)                 |
| D9  | React, Vite, Tailwind, installable PWA           | Create React App is deprecated; PWA requested                                  | Create React App                      |
| D10 | Server-owned timers                              | Alerts still fire if the phone dies or the tab closes                          | Browser timers                        |

## Project setup (Phase 5)

- **P1. One repository with npm workspaces (`apps/web`, `apps/api`).** The web app and API change together, so one PR, one CI run, one history. Rejected: two repositories.
- **P2. Old prototype moved to `legacy/` with `git mv`.** History is kept and we can read the old code while porting. Delete it when its features are ported. Rejected: deleting it at once.
- **P3. Prisma 6 pinned, with `overrides` for `effect` and `deepmerge-ts`.** Prisma 6.19.3 is the last 6.x release and pins vulnerable versions of both. Prisma 7 fixes only `deepmerge-ts`, and also needs a new config file and a database adapter. Remove the overrides when Prisma ships a fix, and plan the Prisma 7 migration as its own task. Rejected: Prisma 7 now, ignoring the audit.
- **P4. Node 24 LTS.** Node 20 reached end of life in April 2026. Rejected: staying on Node 20.
- **P5. zod 4 and React Router 7.** Security advisories have no patched zod 3 or React Router 6 release. Rejected: staying on zod 3 and Router 6.
- **P6. Module boundaries enforced in CI with dependency-cruiser.** The Phase 3 "who may call whom" table is checked on every PR, not just written down. Rejected: a written rule alone.
- **P7. Only `user_id` is a real foreign key across modules.** Each module owns its tables. Other ids are plain columns, so modules can be split later. Rejected: foreign keys between all tables.
- **P8. UUID keys, `timestamptz`, enum types, hashes only.** Ids in links cannot be guessed, times keep their time zone, and OTP codes, refresh tokens and link tokens are never stored raw. Rejected: auto-increment ids, plain timestamps.
- **P9. The database enforces the critical rules** (partial unique indexes, CHECKs, a trigger). One active alert per user, one active walk, the 8 hour cap and the 5 contact limit must hold even if code has a bug. Rejected: checking in code only.
- **P10. `develop` is the default branch. Squash for features, merge commit for releases.** This protects `main`. Squashing a release would make the next release replay old commits. Rejected: squashing everything.
- **P11. CI gates: lint, format, boundaries, tests, build, migrations on an empty Postgres, gitleaks, audit.** A broken migration, a leaked key or a known vulnerability is caught before merge. Rejected: manual checking.
- **P12. Local PostgreSQL in Docker, secrets only in `.env`.** Same version for everyone, disposable, and no data file ever sits in the repo. Rejected: a `.db` file in Git.

## Open decisions

| Item         | Note                                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| OTP provider | Firebase phone auth or Twilio Verify. Confirm with current pricing **before building `feature/identity-otp`**          |
| SMS in India | Twilio's domestic route needs DLT registration. Start early and test with real numbers. The provider is swappable (D7) |
| Free hosting | The worker must stay awake for timers. Choose the host in Phase 10                                                     |
| Map tiles    | Public OpenStreetMap tiles have a usage policy. A tile provider may be needed at launch                                |
| Prisma 7     | Plan the migration, then remove the `overrides` (see P3)                                                               |

- **P13: SmsProvider and PhoneVerifier interfaces live in platform/,** with Fake and real adapters. Identity and Notifications both use them.**

- **P14: Phase 6 builds one vertical slice per module,** in the order identity, contacts, notifications, alerts, tracking, escalation, safewalk, history. The real OTP provider is chosen at the end of 6.2.

- **P15: A registered phone number gets an explicit "already has an account" response at sign-up.** We accept the small enumeration risk, limited by the per-IP and per-phone caps.

- **P16: The refresh token lives in an httpOnly, SameSite=Strict cookie scoped to /api/auth, valid for 30 days, rotated on every use.** A replay outside the 10 s grace window revokes all of that user's tokens. Revisit in Phase 10: Strict only works if the web app and the API share a site, so we'll serve them under one domain or change this deliberately.

- **P17: A password reset uses the OTP engine and returns a 10-minute, single-use token bound to the current password hash. Resetting ends all sessions. A reset request for an unknown number gets the neutral success answer.**
