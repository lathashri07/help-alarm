import bcrypt from 'bcryptjs';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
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

/** 48 random bytes: unguessable, so a fast hash is enough to store it. */
export const generateRefreshToken = () => randomBytes(48).toString('base64url');
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

/**
 * Login for an unknown phone number must take as long as login with a wrong password,
 * otherwise response time reveals which numbers have accounts.
 */
let dummyHash;
export async function burnPasswordCheck(password) {
  dummyHash ??= await hashPassword('dummy-password-for-timing');
  await verifyPassword(password, dummyHash);
}

/** A short fingerprint of a password hash. It changes whenever the password changes. */
export const passwordFingerprint = (passwordHash) => hashToken(passwordHash).slice(0, 16);
