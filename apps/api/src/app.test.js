import request from 'supertest';
import { buildApp } from './app.js';

describe('platform', () => {
  const app = buildApp();

  it('GET /healthz returns ok', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown route returns a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('readiness', () => {
  it('GET /readyz returns 200 when the database answers', async () => {
    const app = buildApp({ checkDb: async () => {} });
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ready' });
  });

  it('GET /readyz returns 503 when the database is down', async () => {
    const app = buildApp({
      checkDb: async () => {
        throw new Error('db down');
      },
    });
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'unavailable' });
  });
});
