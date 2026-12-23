import request from 'supertest';
import { buildApp } from '../../app.js';
import { disconnectDb, getDb, getSmsProvider, resetClock, setClock } from '../../platform/index.js';
import { resetDb } from '../../testing/db.js';
import { bearer, refreshCookieValue, signUp } from '../../testing/users.js';

const app = buildApp();
const A = { phone: '+919876543210', name: 'Asha' };
const B = { phone: '+919999900002', name: 'Bela' };
let now;

const login = (phone, password) => request(app).post('/api/auth/login').send({ phone, password });
const activeTokens = () => getDb().refreshToken.count({ where: { revokedAt: null } });

beforeEach(async () => {
  await resetDb();
  getSmsProvider().sent.length = 0;
  now = new Date('2026-12-22T10:00:00Z');
  setClock(() => now);
});
afterEach(resetClock);
afterAll(disconnectDb);

describe('login', () => {
  it('logs in and sets a locked-down refresh cookie', async () => {
    await signUp(app, A);
    const res = await login(A.phone, 'correct horse');
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Asha');
    expect(res.body.accessToken).toBeDefined();
    expect(JSON.stringify(res.body)).not.toContain('ha_refresh');

    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('ha_refresh='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/auth/);
  });

  it('gives the same answer for a wrong password and an unknown number', async () => {
    await signUp(app, A);
    const wrong = await login(A.phone, 'wrong password');
    const unknown = await login('+919999900003', 'whatever123');
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('never stores the refresh token itself, only a hash', async () => {
    const { res } = await signUp(app, A);
    const raw = refreshCookieValue(res);
    const rows = await getDb().refreshToken.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(raw);
    expect(rows[0].tokenHash).toHaveLength(64);
  });
});

describe('refresh rotation', () => {
  it('issues a new access token and rotates the refresh token', async () => {
    const { agent, res } = await signUp(app, A);
    const first = refreshCookieValue(res);

    const refreshed = await agent.post('/api/auth/refresh');
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeDefined();
    expect(refreshed.body.user.name).toBe('Asha');
    expect(refreshCookieValue(refreshed)).not.toBe(first);

    expect(await activeTokens()).toBe(1); // old one revoked, new one active
    expect(await getDb().refreshToken.count()).toBe(2);
  });

  it('rejects a request with no cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });

  it('treats a replayed old token as theft and ends every session', async () => {
    const { agent, res } = await signUp(app, A);
    const stolen = refreshCookieValue(res);
    await agent.post('/api/auth/refresh'); // the real user rotates normally

    now = new Date(now.getTime() + 11_000); // past the 10 s grace window
    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `ha_refresh=${stolen}`);
    expect(replay.status).toBe(401);
    expect(await activeTokens()).toBe(0); // the real user's new token is dead too
  });

  it('tolerates a replay inside the grace window (two tabs at once)', async () => {
    const { agent, res } = await signUp(app, A);
    const old = refreshCookieValue(res);
    await agent.post('/api/auth/refresh');

    now = new Date(now.getTime() + 3_000);
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', `ha_refresh=${old}`);
    expect(replay.status).toBe(401);
    expect(await activeTokens()).toBe(1); // the new session survives
  });

  it('rejects an expired refresh token', async () => {
    const { agent } = await signUp(app, A);
    now = new Date(now.getTime() + 31 * 24 * 3600 * 1000);
    expect((await agent.post('/api/auth/refresh')).status).toBe(401);
  });
});

describe('logout', () => {
  it('revokes the token, clears the cookie and blocks later refresh', async () => {
    const { agent } = await signUp(app, A);
    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(204);
    expect(await activeTokens()).toBe(0);
    expect((await agent.post('/api/auth/refresh')).status).toBe(401);
  });
});

describe('profile', () => {
  it('requires a login token', async () => {
    expect((await request(app).get('/api/me')).status).toBe(401);
    expect((await request(app).get('/api/me/settings')).status).toBe(401);
  });

  it('returns and updates my profile', async () => {
    const { accessToken } = await signUp(app, A);
    const me = await request(app).get('/api/me').set(bearer(accessToken));
    expect(me.body).toMatchObject({ name: 'Asha', phone: A.phone });

    const patched = await request(app)
      .patch('/api/me')
      .set(bearer(accessToken))
      .send({ name: 'Asha K' });
    expect(patched.body.name).toBe('Asha K');
  });

  it('rejects fields that are not allowed to change', async () => {
    const { accessToken } = await signUp(app, A);
    const res = await request(app)
      .patch('/api/me')
      .set(bearer(accessToken))
      .send({ name: 'Asha', phone: '+919999900009' });
    expect(res.status).toBe(400);
  });
});

describe('settings', () => {
  it('starts with the defaults and accepts valid changes', async () => {
    const { accessToken } = await signUp(app, A);
    const start = await request(app).get('/api/me/settings').set(bearer(accessToken));
    expect(start.body).toMatchObject({ cancelWindowS: 10, ackWindowS: 120, graceS: 60 });

    const changed = await request(app)
      .patch('/api/me/settings')
      .set(bearer(accessToken))
      .send({ ackWindowS: 180, alarmDuringCountdown: false });
    expect(changed.body).toMatchObject({
      ackWindowS: 180,
      alarmDuringCountdown: false,
      cancelWindowS: 10,
    });
  });

  it('rejects out-of-range values and empty changes', async () => {
    const { accessToken } = await signUp(app, A);
    const patch = (body) =>
      request(app).patch('/api/me/settings').set(bearer(accessToken)).send(body);
    expect((await patch({ ackWindowS: 5000 })).status).toBe(400);
    expect((await patch({ graceS: 1 })).status).toBe(400);
    expect((await patch({})).status).toBe(400);
  });
});

describe('privacy: user A can never reach user B (FR-AUTH-05)', () => {
  it('keeps profiles and settings separate', async () => {
    const a = await signUp(app, A);
    const b = await signUp(app, B);

    expect((await request(app).get('/api/me').set(bearer(a.accessToken))).body.name).toBe('Asha');
    expect((await request(app).get('/api/me').set(bearer(b.accessToken))).body.name).toBe('Bela');

    // A tries to point the request at B's id. It is refused, and B is untouched.
    const attack = await request(app)
      .patch('/api/me')
      .set(bearer(a.accessToken))
      .send({ name: 'Hacked', id: b.user.id, userId: b.user.id });
    expect(attack.status).toBe(400);

    await request(app).patch('/api/me').set(bearer(a.accessToken)).send({ name: 'Asha K' });
    await request(app)
      .patch('/api/me/settings')
      .set(bearer(a.accessToken))
      .send({ cancelWindowS: 20 });

    const bAfter = await request(app).get('/api/me').set(bearer(b.accessToken));
    const bSettings = await request(app).get('/api/me/settings').set(bearer(b.accessToken));
    expect(bAfter.body.name).toBe('Bela');
    expect(bSettings.body.cancelWindowS).toBe(10);
  });
});
