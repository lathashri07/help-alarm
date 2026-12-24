import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/** status: 'loading' (restoring session), 'anonymous' or 'authenticated' */
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
