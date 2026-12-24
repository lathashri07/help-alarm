import axios from 'axios';

const options = { baseURL: import.meta.env.VITE_API_BASE_URL || '/api', withCredentials: true };

/** Plain client: no token, no retry. Used for login, refresh and logout. */
export const bare = axios.create(options);
/** Client for everything else: adds the token, and refreshes it once if it has expired. */
export const api = axios.create(options);

let accessToken = null; // memory only, never localStorage
let sessionLostHandler = () => {};

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
  accessToken = token;
};
export const onSessionLost = (handler) => {
  sessionLostHandler = handler;
};

let inFlight = null;

/** Asks the server for a new access token. Simultaneous callers share one request. */
export function refreshAccessToken() {
  if (!inFlight) {
    inFlight = bare
      .post('/auth/refresh')
      .then(({ data }) => {
        accessToken = data.accessToken;
        return data; // { user, accessToken }
      })
      .catch((err) => {
        accessToken = null;
        throw err;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

const EXPIRED = new Set(['INVALID_TOKEN', 'UNAUTHENTICATED']);

api.interceptors.response.use(undefined, async (error) => {
  const { response, config } = error;
  const code = response?.data?.error?.code;
  // Only a dead token earns a refresh, and only one retry per request (no loops).
  if (response?.status !== 401 || !EXPIRED.has(code) || config?._retried) throw error;
  config._retried = true;
  try {
    await refreshAccessToken();
  } catch {
    sessionLostHandler();
    throw error;
  }
  return api(config);
});

/** Turns any failure into { code, message, details } that forms can show. */
export function toApiError(err) {
  const e = err?.response?.data?.error;
  if (e) return { code: e.code, message: e.message, details: e.details ?? {} };
  return {
    code: 'NETWORK',
    message: 'Cannot reach Help Alarm. Check your connection and try again.',
    details: {},
  };
}
