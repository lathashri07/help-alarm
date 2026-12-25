import request from 'supertest';
import { buildApp } from '../../app.js';
import {
  disconnectDb,
  getDb,
  getSmsProvider,
  resetClock,
  setClock,
  signAccessToken,
} from '../../platform/index.js';
import { resetDb } from '../../testing/db.js';
import { signUp } from '../../testing/users.js';

const app = buildApp();
const A = { phone: '+919876543210', name: 'Asha' };
let now;

const post = (path, body) => request(app).post(`/api/auth${path}`).send(body);
const login = (phone, password) => post('/login', { phone, password });
const reset = (resetToken, newPassword = 'brand new pass') =>
  post('/password/reset', { resetToken, newPassword });

async function resetTokenFor(phone) {
  await post('/otp/request', { phone, purpose: 'PASSWORD_RESET' });
  const code = getSmsProvider()
    .lastTo(phone)
    .body.match(/\b(\d{6})\b/)[1];
  const res = await post('/otp/verify', { phone, purpose: 'PASSWORD_RESET', code });
  return res.body.resetToken;
}

beforeEach(async () => {
  await resetDb();
  getSmsProvider().sent.length = 0;
  now = new Date('2026-12-22T10:00:00Z');
  setClock(() => now);
});
afterEach(resetClock);
afterAll(disconnectDb);

describe('forgot password', () => {
  it('resets the password end to end', async () => {
    await signUp(app, A);
    const token = await resetTokenFor(A.phone);
    expect(token).toBeDefined();

    expect((await reset(token)).status).toBe(204);
    expect((await login(A.phone, 'correct horse')).status).toBe(401); // old password is dead
    expect((await login(A.phone, 'brand new pass')).status).toBe(200);
  });

  it('gives the same answer for an unknown number and sends nothing', async () => {
    await signUp(app, A);
    getSmsProvider().sent.length = 0;

    const known = await post('/otp/request', { phone: A.phone, purpose: 'PASSWORD_RESET' });
    const unknown = await post('/otp/request', {
      phone: '+919999900003',
      purpose: 'PASSWORD_RESET',
    });
    expect(unknown.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
    expect(getSmsProvider().sent).toHaveLength(1); // only the real account got a code
  });

  it('cannot verify a code for an unknown number', async () => {
    await post('/otp/request', { phone: '+919999900003', purpose: 'PASSWORD_RESET' });
    const res = await post('/otp/verify', {
      phone: '+919999900003',
      purpose: 'PASSWORD_RESET',
      code: '123456',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OTP_INVALID');
  });

  it('does not hand out a reset token for a wrong code', async () => {
    await signUp(app, A);
    await post('/otp/request', { phone: A.phone, purpose: 'PASSWORD_RESET' });
    const res = await post('/otp/verify', {
      phone: A.phone,
      purpose: 'PASSWORD_RESET',
      code: '000000',
    });
    expect(res.status).toBe(400);
    expect(res.body.resetToken).toBeUndefined();
  });

  it('ends every session after a reset', async () => {
    const { agent } = await signUp(app, A);
    expect((await reset(await resetTokenFor(A.phone))).status).toBe(204);

    expect((await agent.post('/api/auth/refresh')).status).toBe(401);
    expect(await getDb().refreshToken.count({ where: { revokedAt: null } })).toBe(0);
  });

  it('works only once per token', async () => {
    await signUp(app, A);
    const token = await resetTokenFor(A.phone);
    expect((await reset(token, 'first new pass')).status).toBe(204);

    const again = await reset(token, 'attacker pass');
    expect(again.status).toBe(401);
    expect(again.body.error.code).toBe('RESET_TOKEN_INVALID');
    expect((await login(A.phone, 'first new pass')).status).toBe(200);
    expect((await login(A.phone, 'attacker pass')).status).toBe(401);
  });

  it('rejects a weak new password and leaves the old one working', async () => {
    await signUp(app, A);
    const res = await reset(await resetTokenFor(A.phone), 'short');
    expect(res.status).toBe(400);
    expect((await login(A.phone, 'correct horse')).status).toBe(200);
  });

  it('keeps token types apart', async () => {
    const { accessToken } = await signUp(app, A);
    expect((await reset(accessToken)).status).toBe(401); // access token as reset token
    expect((await reset(signAccessToken('x'))).status).toBe(401);
    expect((await reset('garbage')).status).toBe(401);

    // and a reset token cannot create an account
    const resetToken = await resetTokenFor(A.phone);
    const reg = await post('/register', {
      signupToken: resetToken,
      name: 'X',
      password: 'correct horse',
      privacyVersion: '1',
    });
    expect(reg.status).toBe(401);
  });
});
