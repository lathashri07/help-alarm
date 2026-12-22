import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import {
  AppError,
  asyncHandler,
  clock,
  config,
  errorHandler,
  getSmsProvider,
  requireAuth,
  resetClock,
  setClock,
  signAccessToken,
  validate,
  signPurposeToken,
} from './index.js';

function makeApp() {
  const app = express();
  app.use(express.json());
  app.post('/echo', validate({ body: z.object({ name: z.string().min(1) }) }), (req, res) =>
    res.json(req.body),
  );
  app.get(
    '/boom',
    asyncHandler(async () => {
      throw new AppError(409, 'CONFLICT', 'Already exists');
    }),
  );
  app.get('/me', requireAuth, (req, res) => res.json({ id: req.user.id }));
  app.use(errorHandler);
  return app;
}

describe('validate', () => {
  const app = makeApp();

  it('rejects bad input with field details', async () => {
    const res = await request(app).post('/echo').send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
    expect(res.body.error.details.name).toBeDefined();
  });

  it('passes good input through', async () => {
    const res = await request(app).post('/echo').send({ name: 'Asha' });
    expect(res.body).toEqual({ name: 'Asha' });
  });
});

describe('asyncHandler', () => {
  it('turns a thrown AppError in an async route into a JSON error', async () => {
    const res = await request(makeApp()).get('/boom');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('requireAuth', () => {
  const app = makeApp();

  it('rejects a missing token', async () => {
    const res = await request(app).get('/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('accepts a valid token and sets req.user', async () => {
    const token = signAccessToken('user-123');
    const res = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 'user-123' });
  });

  it('rejects a token signed with another key', async () => {
    const forged = jwt.sign({}, 'some-other-secret-some-other-secret-1', {
      subject: 'user-123',
      issuer: 'help-alarm',
    });
    const res = await request(app).get('/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({}, config.JWT_ACCESS_SECRET, {
      subject: 'user-123',
      issuer: 'help-alarm',
      expiresIn: -10,
    });
    const res = await request(app).get('/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a signup token used as a login token', async () => {
    const signup = signPurposeToken('signup', '+919876543210', '10m');
    const res = await request(app).get('/me').set('Authorization', `Bearer ${signup}`);
    expect(res.status).toBe(401);
  });
});

describe('clock', () => {
  afterEach(() => resetClock());

  it('can be moved for timer tests', () => {
    setClock(() => new Date('2026-01-01T00:00:00Z'));
    expect(clock.plusSeconds(10).toISOString()).toBe('2026-01-01T00:00:10.000Z');
  });
});

describe('fake SMS provider', () => {
  it('records messages and never sends the same idempotency key twice', async () => {
    const sms = getSmsProvider();
    const msg = { to: '+919999900001', body: 'Your code is 123456', idempotencyKey: 'otp-1' };
    const first = await sms.send(msg);
    const second = await sms.send(msg);
    expect(second.providerMessageId).toBe(first.providerMessageId);
    expect(sms.sent.filter((m) => m.idempotencyKey === 'otp-1')).toHaveLength(1);
    expect(sms.lastTo('+919999900001').body).toContain('123456');
  });
});
