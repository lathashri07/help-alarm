import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Splash from '../../components/Splash.jsx';
import { useAuth } from './auth-context.js';

/** Logged-in pages. Guests are sent to /login and returned here afterwards. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Splash />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Login and sign-up pages. Someone already logged in has no reason to see them. */
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <Splash />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
