# Help Alarm

> Help is one word away.

Help Alarm is an installable web app (PWA) for personal safety. In an emergency, the user presses SOS or says the trigger word. The people they chose are alerted by SMS, level by level, until someone answers.

**Status:** project setup is complete (Phase 5). Feature work starts in Phase 6.

## Planned features

These are designed in Phase 4 and built from Phase 6:

- SOS button and voice trigger, with a short window to cancel by mistake
- A circle of up to 5 trusted contacts, ordered into levels, escalating until someone acknowledges
- Safe-Walk: a timer the server owns, so it still fires if the phone dies or the tab closes
- Public pages for contacts, no login needed: invite, live tracking, opt-out
- Offline mode: an SOS is queued and sent when the connection returns

## Tech stack

| Area       | Choice                                                  |
| ---------- | ------------------------------------------------------- |
| Web        | React 18, Vite, Tailwind CSS, installable PWA           |
| API        | Node.js, Express 4, a modular monolith with 8 modules   |
| Database   | PostgreSQL 16 with Prisma 6                             |
| Jobs       | pg-boss on Postgres, run by a separate worker process   |
| Validation | zod                                                     |
| Tests      | Vitest, Testing Library, supertest                      |
| Quality    | ESLint, Prettier, Husky, dependency-cruiser             |
| CI         | GitHub Actions (checks, migrations, secret scan, audit) |

Why each choice was made: [docs/decisions.md](docs/decisions.md).

## Repository layout

```
apps/
  web/        React PWA (screens map to the Phase 4 design boards)
  api/        Express API and worker
    prisma/   schema.prisma, migrations, extra-constraints.sql
    src/
      platform/   shared tools: config, logging, errors, events, queue, db
      modules/    identity, contacts, alerts, escalation, safewalk,
                  tracking, notifications, history
docs/         decision log and incident notes
legacy/       the old prototype, kept only until its features are ported
```

## Getting started

You need Git, Docker Desktop, and Node.js 24 LTS (see `.nvmrc`).

```bash
git clone https://github.com/lathashri07/help-alarm.git
cd help-alarm
npm install
cp apps/api/.env.example apps/api/.env
```

On Windows PowerShell, use `Copy-Item apps/api/.env.example apps/api/.env`.

Open `apps/api/.env` and set `JWT_ACCESS_SECRET` to a long random value:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Push notifications need their own keys (not needed until that feature is built): `npx web-push generate-vapid-keys`.

Start everything:

```bash
npm run db:up                     # PostgreSQL in Docker
npm run db:migrate -w apps/api    # create the tables
npm run dev:api                   # API on http://localhost:5000
npm run dev:worker                # background jobs (second terminal)
npm run dev:web                   # web app on http://localhost:5173
```

Check the API: `http://localhost:5000/healthz` (alive) and `/readyz` (can reach the database).

## Commands

| Command                           | What it does                                                      |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm run check`                   | Lint, format check, module boundaries, tests. Run before you push |
| `npm test`                        | Tests in both apps                                                |
| `npm run lint` / `lint:fix`       | Find (and fix) code problems                                      |
| `npm run format` / `format:check` | Format code with Prettier (or only check it)                      |
| `npm run depcruise`               | Check that modules only call the modules they may                 |
| `npm run build`                   | Production build of the web app                                   |
| `npm run db:up` / `db:down`       | Start or stop local PostgreSQL                                    |
| `npm run db:psql`                 | Open a SQL shell on the local database                            |

## How the backend is organised

Each business area is a module with the same shape: `index.js` (its public face), `service.js`, `repository.js`, `http/routes.js`, and sometimes `jobs.js`. A module may call only the modules below, and only through their `index.js`. CI fails if the rule is broken.

| Module        | May call                                            |
| ------------- | --------------------------------------------------- |
| identity      | none                                                |
| contacts      | none                                                |
| notifications | none                                                |
| alerts        | identity                                            |
| safewalk      | alerts, identity, notifications                     |
| tracking      | alerts, safewalk                                    |
| escalation    | alerts, contacts, notifications, tracking, identity |
| history       | alerts, escalation, notifications, tracking         |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the branch flow, commit style and checks. Past incidents and what we learned are in [docs/incidents](docs/incidents).
