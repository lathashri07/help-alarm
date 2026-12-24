import { useCallback, useEffect, useMemo, useState } from 'react';
import { onSessionLost, refreshAccessToken, setAccessToken } from '../../lib/api.js';
import * as authApi from './authApi.js';
import { AuthContext } from './auth-context.js';

const ANONYMOUS = { status: 'anonymous', user: null };

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null });

  useEffect(() => {
    let alive = true;
    onSessionLost(() => setState(ANONYMOUS));
    // On every page load, ask the server whether the refresh cookie is still good.
    refreshAccessToken()
      .then(({ user }) => alive && setState({ status: 'authenticated', user }))
      .catch(() => alive && setState(ANONYMOUS));
    return () => {
      alive = false;
    };
  }, []);

  /** Call with the { user, accessToken } that login, register or refresh returned. */
  const startSession = useCallback(({ user, accessToken }) => {
    setAccessToken(accessToken);
    setState({ status: 'authenticated', user });
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setState(ANONYMOUS);
    }
  }, []);

  const value = useMemo(() => ({ ...state, startSession, logout }), [state, startSession, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
