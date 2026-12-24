import jwt from 'jsonwebtoken';
import { config } from './config.js';

const ISSUER = 'help-alarm';
const ACCESS_TTL = '15m'; // Phase 3 D4: short-lived, so a stolen token expires quickly

export function signAccessToken(userId) {
  return jwt.sign({}, config.JWT_ACCESS_SECRET, {
    subject: userId,
    issuer: ISSUER,
    audience: 'access',
    expiresIn: ACCESS_TTL,
    algorithm: 'HS256',
  });
}

/** Throws if the token is wrong, expired, for another purpose, or signed with another key. */
export function verifyAccessToken(token) {
  return jwt.verify(token, config.JWT_ACCESS_SECRET, {
    issuer: ISSUER,
    audience: 'access',
    algorithms: ['HS256'],
  });
}

/** Single-purpose tokens such as 'signup'. They can never be used as login tokens. */
export function signPurposeToken(purpose, subject, expiresIn, claims = {}) {
  if (purpose === 'access') throw new Error('Use signAccessToken for access tokens.');
  return jwt.sign(claims, config.JWT_ACCESS_SECRET, {
    subject,
    issuer: ISSUER,
    audience: purpose,
    expiresIn,
    algorithm: 'HS256',
  });
}

export function verifyPurposeToken(purpose, token) {
  return jwt.verify(token, config.JWT_ACCESS_SECRET, {
    issuer: ISSUER,
    audience: purpose,
    algorithms: ['HS256'],
  });
}
