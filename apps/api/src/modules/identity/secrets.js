import bcrypt from 'bcryptjs';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { config } from '../../platform/index.js';

export const OTP_LENGTH = 6;

/** Cryptographically random, zero-padded: "004821". Never Math.random(). */
export function generateOtp() {
  return String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

/**
 * A 6-digit code has only a million possibilities, so a plain hash could be reversed in
 * milliseconds if the table leaked. HMAC with a server secret makes the stored value useless
 * without that secret.
 */
export function hashOtp(phone, code) {
  return createHmac('sha256', config.JWT_ACCESS_SECRET)
    .update(`otp:${phone}:${code}`)
    .digest('hex');
}

export function otpMatches(phone, code, storedHash) {
  const a = Buffer.from(hashOtp(phone, code), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b); // constant time
}

const COST = config.NODE_ENV === 'test' ? 4 : 12; // slow on purpose in production, fast in tests
export const hashPassword = (password) => bcrypt.hash(password, COST);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);
