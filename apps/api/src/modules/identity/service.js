// Business rules for identity. Calls its own repository and other modules' index.js only.
import {
  AppError,
  clock,
  getSmsProvider,
  signAccessToken,
  signPurposeToken,
  verifyPurposeToken,
} from '../../platform/index.js';
import * as repo from './repository.js';
import { generateOtp, hashOtp, hashPassword, otpMatches } from './secrets.js';

const OTP_TTL_S = 300; // 5 minutes
const RESEND_COOLDOWN_S = 60;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;
const SIGNUP_TOKEN_TTL = '10m';

const otpInvalid = () =>
  new AppError(400, 'OTP_INVALID', 'That code is wrong or has expired. Ask for a new one.');
const otpLocked = () =>
  new AppError(429, 'OTP_LOCKED', 'Too many wrong attempts. Ask for a new code.');

const publicUser = (user) => ({ id: user.id, name: user.name, phone: user.phoneE164 });

export async function requestOtp({ phone, purpose }) {
  if (purpose === 'SIGNUP' && (await repo.findUserByPhone(phone))) {
    throw new AppError(409, 'PHONE_TAKEN', 'This number already has an account. Log in instead.');
  }

  const now = clock.now();
  const last = await repo.latestChallenge(phone, purpose);
  if (last) {
    const wait = RESEND_COOLDOWN_S - Math.floor((now - last.createdAt) / 1000);
    if (wait > 0) {
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Wait ${wait} seconds before asking for a new code.`,
        {
          retryAfterS: wait,
        },
      );
    }
  }
  const hourAgo = new Date(now.getTime() - 3_600_000);
  if ((await repo.countChallengesSince(phone, purpose, hourAgo)) >= MAX_CODES_PER_HOUR) {
    throw new AppError(429, 'OTP_LIMIT', 'Too many codes requested. Try again later.');
  }

  const code = generateOtp();
  const challenge = await repo.createChallenge({
    phoneE164: phone,
    purpose,
    codeHash: hashOtp(phone, code),
    expiresAt: clock.plusSeconds(OTP_TTL_S),
    createdAt: now,
  });

  await getSmsProvider().send({
    to: phone,
    body: `Help Alarm: your code is ${code}. It expires in 5 minutes. Do not share it.`,
    idempotencyKey: `otp:${challenge.id}`,
  });

  // The code itself is never returned to the client.
  return { expiresInS: OTP_TTL_S, resendInS: RESEND_COOLDOWN_S };
}

export async function verifyOtp({ phone, purpose, code }) {
  const challenge = await repo.latestChallenge(phone, purpose);
  const now = clock.now();
  // Same message for "no code", "used", "expired" and "wrong", so nothing leaks.
  if (!challenge || challenge.consumedAt || challenge.expiresAt <= now) throw otpInvalid();
  if (challenge.attempts >= MAX_ATTEMPTS) throw otpLocked();

  // Count the guess BEFORE checking it, so parallel guesses cannot beat the limit.
  if (!(await repo.recordAttempt(challenge.id, MAX_ATTEMPTS))) throw otpLocked();

  if (!otpMatches(phone, code, challenge.codeHash)) {
    const err = otpInvalid();
    err.details = { attemptsLeft: MAX_ATTEMPTS - challenge.attempts - 1 };
    throw err;
  }
  if (!(await repo.consumeChallenge(challenge.id, now))) throw otpInvalid();

  return { signupToken: signPurposeToken('signup', phone, SIGNUP_TOKEN_TTL) };
}

export async function register({ signupToken, name, password }) {
  let phone;
  try {
    phone = verifyPurposeToken('signup', signupToken).sub;
  } catch {
    throw new AppError(401, 'SIGNUP_TOKEN_INVALID', 'Verify your phone again to continue.');
  }

  const passwordHash = await hashPassword(password);
  let user;
  try {
    user = await repo.createUserWithSettings({
      phoneE164: phone,
      name,
      passwordHash,
      verifiedAt: clock.now(),
    });
  } catch (err) {
    // P2002 = unique rule broken: this phone already has an account (token reused).
    if (err.code === 'P2002')
      throw new AppError(409, 'PHONE_TAKEN', 'This number already has an account.');
    throw err;
  }
  return { user: publicUser(user), accessToken: signAccessToken(user.id) };
}

// ---- Public API (exported through index.js) ----
export async function getUser(userId) {
  const user = await repo.findUserById(userId);
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    phoneE164: user.phoneE164,
    phoneVerifiedAt: user.phoneVerifiedAt,
  };
}

export const getSettings = (userId) => repo.findSettings(userId);
