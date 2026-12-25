import request from 'supertest';
import { getSmsProvider } from '../platform/index.js';

/** Signs a user up through the real API. `agent` keeps cookies like a browser would. */
export async function signUp(
  app,
  { phone = '+919876543210', name = 'Asha', password = 'correct horse' } = {},
) {
  const agent = request.agent(app);
  await agent.post('/api/auth/otp/request').send({ phone, purpose: 'SIGNUP' });
  const code = getSmsProvider()
    .lastTo(phone)
    .body.match(/\b(\d{6})\b/)[1];
  const verified = await agent
    .post('/api/auth/otp/verify')
    .send({ phone, purpose: 'SIGNUP', code });
  const res = await agent
    .post('/api/auth/register')
    .send({ signupToken: verified.body.signupToken, name, password, privacyVersion: '1' });
  return { agent, res, user: res.body.user, accessToken: res.body.accessToken, phone, password };
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

/** Reads the raw refresh-token value out of a response's Set-Cookie header. */
export function refreshCookieValue(res) {
  const line = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('ha_refresh='));
  return line?.split(';')[0].split('=')[1];
}
