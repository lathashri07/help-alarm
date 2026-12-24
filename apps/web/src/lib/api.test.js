import { AxiosError } from 'axios';
import { api, bare, getAccessToken, onSessionLost, setAccessToken } from './api.js';

function respond(config, status, data) {
  const response = { data, status, statusText: '', headers: {}, config };
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(
    new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', config, null, response),
  );
}
const expired = { error: { code: 'INVALID_TOKEN', message: 'expired' } };

let refreshCalls;

beforeEach(() => {
  refreshCalls = 0;
  setAccessToken('expired-token');
  onSessionLost(() => {});
  bare.defaults.adapter = async (config) => {
    refreshCalls++;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return respond(config, 200, { accessToken: 'fresh', user: { id: 'u1' } });
  };
  api.defaults.adapter = async (config) =>
    config.headers.get('Authorization') === 'Bearer fresh'
      ? respond(config, 200, { ok: true })
      : respond(config, 401, expired);
});

describe('api client', () => {
  it('refreshes once for simultaneous expired requests, then retries them all', async () => {
    const results = await Promise.all([
      api.get('/me'),
      api.get('/me/settings'),
      api.get('/contacts'),
    ]);
    expect(results.every((r) => r.data.ok)).toBe(true);
    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe('fresh');
  });

  it('reports a lost session when the refresh fails', async () => {
    const lost = vi.fn();
    onSessionLost(lost);
    bare.defaults.adapter = async (config) =>
      respond(config, 401, { error: { code: 'SESSION_EXPIRED', message: 'gone' } });

    await expect(api.get('/me')).rejects.toBeDefined();
    expect(lost).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
  });

  it('does not try to refresh for other kinds of 401', async () => {
    api.defaults.adapter = async (config) =>
      respond(config, 401, { error: { code: 'INVALID_CREDENTIALS', message: 'no' } });
    await expect(api.get('/anything')).rejects.toBeDefined();
    expect(refreshCalls).toBe(0);
  });

  it('retries a request only once', async () => {
    api.defaults.adapter = async (config) => respond(config, 401, expired); // never accepts the token
    await expect(api.get('/me')).rejects.toBeDefined();
    expect(refreshCalls).toBe(1);
  });
});
