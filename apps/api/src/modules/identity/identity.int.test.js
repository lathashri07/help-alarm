import request from 'supertest';
import { buildApp } from '../../app.js';
import {
  disconnectDb,
  events,
  EVENTS,
  getDb,
  getSmsProvider,
  resetClock,
  setClock,
  signAccessToken,
  verifyAccessToken,
} from '../../platform/index.js';
import { resetDb } from '../../testing/db.js';

const app = buildApp();
const PHONE = '+919876543210';
let now;

const lastCode = () =>
  getSmsProvider()
    .lastTo(PHONE)
    .body.match(/\b(\d{6})\b/)[1];
const post = (path, body) => request(app).post(`/api/auth${path}`).send(body);
const requestOtp = (phone = PHONE) => post('/otp/request', { phone, purpose: 'SIGNUP' });
const verify = (code, phone = PHONE) => post('/otp/verify', { phone, purpose: 'SIGNUP', code });
const register = (signupToken, extra = {}) =>
  post('/register', {
    signupToken,
    name: 'Asha',
    password: 'correct horse',
    privacyVersion: '1',
    ...extra,
  });

async function verifiedToken() {
  await requestOtp();
  return (await verify(lastCode())).body.signupToken;
}

const registered = [];
events.on(EVENTS.USER_REGISTERED, (payload) => registered.push(payload));

beforeEach(async () => {
  registered.length = 0;
  await resetDb();
  getSmsProvider().sent.length = 0;
  now = new Date('2026-12-22T10:00:00Z');
  setClock(() => now);
});
afterEach(resetClock);
afterAll(disconnectDb);

describe('sign-up flow', () => {
  it('signs a user up end to end', async () => {
    const reqRes = await requestOtp();
    expect(reqRes.status).toBe(200);
    expect(JSON.stringify(reqRes.body)).not.toMatch(/\d{6}/); // code never in the response

    const verifyRes = await verify(lastCode());
    expect(verifyRes.status).toBe(200);

    const regRes = await register(verifyRes.body.signupToken);
    expect(regRes.status).toBe(201);
    expect(regRes.body.user).toMatchObject({ name: 'Asha', phone: PHONE });

    const user = await getDb().user.findUnique({
      where: { phoneE164: PHONE },
      include: { settings: true },
    });
    expect(user.passwordHash.startsWith('$2')).toBe(true);
    expect(user.passwordHash).not.toContain('correct horse');
    expect(user.phoneVerifiedAt).not.toBeNull();
    expect(user.settings.cancelWindowS).toBe(10);
    expect(verifyAccessToken(regRes.body.accessToken).sub).toBe(user.id);
  });

  it('accepts a number typed the Indian way', async () => {
    await requestOtp('98765 43210');
    expect(getSmsProvider().lastTo(PHONE)).toBeDefined();
  });

  it('rejects an invalid phone number', async () => {
    const res = await requestOtp('12345');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('refuses a number that already has an account', async () => {
    await register(await verifiedToken());
    const res = await requestOtp();
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PHONE_TAKEN');
  });
});

describe('OTP rules', () => {
  it('makes you wait 60 seconds before a new code', async () => {
    await requestOtp();
    const early = await requestOtp();
    expect(early.status).toBe(429);
    expect(early.body.error.code).toBe('OTP_COOLDOWN');

    now = new Date(now.getTime() + 61_000);
    expect((await requestOtp()).status).toBe(200);
  });

  it('allows at most 5 codes per hour', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await requestOtp()).status).toBe(200);
      now = new Date(now.getTime() + 61_000);
    }
    const sixth = await requestOtp();
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.code).toBe('OTP_LIMIT');
  });

  it('locks the code after 5 wrong guesses, even for the right code', async () => {
    await requestOtp();
    const good = lastCode();
    const bad = good === '000000' ? '111111' : '000000';

    for (let left = 4; left >= 0; left--) {
      const res = await verify(bad);
      expect(res.status).toBe(400);
      expect(res.body.error.details.attemptsLeft).toBe(left);
    }
    const locked = await verify(good);
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('OTP_LOCKED');
  });

  it('rejects an expired code', async () => {
    await requestOtp();
    const code = lastCode();
    now = new Date(now.getTime() + 301_000);
    const res = await verify(code);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OTP_INVALID');
  });

  it('does not accept the same code twice', async () => {
    await requestOtp();
    const code = lastCode();
    expect((await verify(code)).status).toBe(200);
    expect((await verify(code)).status).toBe(400);
  });
});

describe('register', () => {
  it('rejects a missing or fake signup token', async () => {
    expect((await register('garbage')).status).toBe(401);
  });

  it('rejects an access token used as a signup token', async () => {
    const res = await register(signAccessToken('some-user-id'));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SIGNUP_TOKEN_INVALID');
  });

  it('rejects a weak password', async () => {
    const res = await register(await verifiedToken(), { password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.password).toBeDefined();
  });

  it('cannot create a second account with the same signup token', async () => {
    const token = await verifiedToken();
    expect((await register(token)).status).toBe(201);
    const again = await register(token);
    expect(again.status).toBe(409);
    expect(await getDb().user.count()).toBe(1);
  });

  it('requires the privacy notice to be accepted', async () => {
    const res = await register(await verifiedToken(), { privacyVersion: undefined });
    expect(res.status).toBe(400);
    expect(res.body.error.details.privacyVersion).toBeDefined();
  });

  it('announces the new user so History can record the consent', async () => {
    const res = await register(await verifiedToken());
    expect(registered).toEqual([
      expect.objectContaining({ userId: res.body.user.id, privacyVersion: '1' }),
    ]);
  });
});
