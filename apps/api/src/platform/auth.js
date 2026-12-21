import { AppError } from './errors.js';
import { verifyAccessToken } from './tokens.js';

/** Protects a route. On success, req.user.id is the logged-in user. */
export function requireAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Log in to continue.'));
  }
  try {
    req.user = { id: verifyAccessToken(token).sub };
    return next();
  } catch {
    return next(new AppError(401, 'INVALID_TOKEN', 'Your session has expired. Log in again.'));
  }
}
