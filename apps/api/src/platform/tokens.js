import jwt from 'jsonwebtoken';
import { config } from './config.js';

const ISSUER = 'help-alarm';
const ACCESS_TTL = '15m'; // Phase 3 D4: short-lived, so a stolen token expires quickly

export function signAccessToken(userId) {
  return jwt.sign({}, config.JWT_ACCESS_SECRET, {
    subject: userId,
    issuer: ISSUER,
    expiresIn: ACCESS_TTL,
    algorithm: 'HS256',
  });
}

/** Throws if the token is wrong, expired or signed with another key. */
export function verifyAccessToken(token) {
  return jwt.verify(token, config.JWT_ACCESS_SECRET, { issuer: ISSUER, algorithms: ['HS256'] });
}
