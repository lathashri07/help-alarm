import {
  AppError,
  clock,
  events,
  EVENTS,
  getSmsProvider,
  signAccessToken,
  signPurposeToken,
  verifyPurposeToken,
} from '../../platform/index.js';
import * as repo from './repository.js';
import {
  burnPasswordCheck,
  generateOtp,
  generateRefreshToken,
  hashOtp,
  hashPassword,
  hashToken,
  otpMatches,
  passwordFingerprint,
  verifyPassword,
} from './secrets.js';

const OTP_TTL_S = 300; // 5 minutes
const RESEND_COOLDOWN_S = 60;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;
const SIGNUP_TOKEN_TTL = '10m';
const REFRESH_TTL_S = 30 * 24 * 3600; // 30 days
const REFRESH_REUSE_GRACE_S = 10; // two tabs may refresh with the same token at once

const RESET_TOKEN_TTL = '10m';

// Plain text for now. Indian operators need pre-approved (DLT) templates before launch.
const OTP_MESSAGES = {
  SIGNUP: (code) => `Help Alarm: your code is ${code}. It expires in 5 minutes. Do not share it.`,
  PASSWORD_RESET: (code) =>
    `Help Alarm: your password reset code is ${code}. It expires in 5 minutes. If you did not ask for it, ignore this message.`,
};

const resetTokenInvalid = () =>
  new AppError(401, 'RESET_TOKEN_INVALID', 'This reset has expired. Start again.');

const otpInvalid = () =>
  new AppError(400, 'OTP_INVALID', 'That code is wrong or has expired. Ask for a new one.');
const otpLocked = () =>
  new AppError(429, 'OTP_LOCKED', 'Too many wrong attempts. Ask for a new code.');
const invalidCredentials = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Phone number or password is wrong.');
const sessionExpired = () =>
  new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Log in again.');

const publicUser = (user) => ({ id: user.id, name: user.name, phone: user.phoneE164 });
const publicSettings = (s) => ({
  cancelWindowS: s.cancelWindowS,
  ackWindowS: s.ackWindowS,
  graceS: s.graceS,
  alarmDuringCountdown: s.alarmDuringCountdown,
  notifyTogether: s.notifyTogether,
});

/** Creates the refresh token (stored hashed) and the short-lived access token. */
async function startSession(user) {
  const refreshToken = generateRefreshToken();
  const refreshExpiresAt = clock.plusSeconds(REFRESH_TTL_S);
  await repo.createRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshExpiresAt,
    createdAt: clock.now(),
  });
  return {
    user: publicUser(user),
    accessToken: signAccessToken(user.id),
    refreshToken,
    refreshExpiresAt,
  };
}

// ---------- OTP and sign-up ----------
export async function requestOtp({ phone, purpose }) {
  const user = await repo.findUserByPhone(phone);
  if (purpose === 'SIGNUP' && user) {
    throw new AppError(409, 'PHONE_TAKEN', 'This number already has an account. Log in instead.');
  }

  const reply = { expiresInS: OTP_TTL_S, resendInS: RESEND_COOLDOWN_S };
  // Password reset never reveals whether a number has an account: same answer, nothing sent.
  if (purpose === 'PASSWORD_RESET' && !user) return reply;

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
    body: OTP_MESSAGES[purpose](code),
    idempotencyKey: `otp:${challenge.id}`,
  });

  return reply;
}

export async function verifyOtp({ phone, purpose, code }) {
  const challenge = await repo.latestChallenge(phone, purpose);
  const now = clock.now();
  if (!challenge || challenge.consumedAt || challenge.expiresAt <= now) throw otpInvalid();
  if (challenge.attempts >= MAX_ATTEMPTS) throw otpLocked();

  if (!(await repo.recordAttempt(challenge.id, MAX_ATTEMPTS))) throw otpLocked();

  if (!otpMatches(phone, code, challenge.codeHash)) {
    const err = otpInvalid();
    err.details = { attemptsLeft: MAX_ATTEMPTS - challenge.attempts - 1 };
    throw err;
  }
  if (!(await repo.consumeChallenge(challenge.id, now))) throw otpInvalid();

  if (purpose === 'PASSWORD_RESET') {
    const user = await repo.findUserByPhone(phone);
    if (!user) throw otpInvalid();
    // The fingerprint ties this token to the CURRENT password, so it dies after one use.
    return {
      resetToken: signPurposeToken('password-reset', user.id, RESET_TOKEN_TTL, {
        pw: passwordFingerprint(user.passwordHash),
      }),
    };
  }

  return { signupToken: signPurposeToken('signup', phone, SIGNUP_TOKEN_TTL) };
}

export async function register({ signupToken, name, password, privacyVersion }) {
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
    if (err.code === 'P2002')
      throw new AppError(409, 'PHONE_TAKEN', 'This number already has an account.');
    throw err;
  }
  events.emit(EVENTS.USER_REGISTERED, { userId: user.id, privacyVersion, at: clock.now() });
  return startSession(user);
}

// ---------- Login, refresh, logout ----------
export async function login({ phone, password }) {
  const user = await repo.findUserByPhone(phone);
  if (!user) {
    await burnPasswordCheck(password);
    throw invalidCredentials(); // same answer as a wrong password
  }
  if (!(await verifyPassword(password, user.passwordHash))) throw invalidCredentials();
  return startSession(user);
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) throw sessionExpired();
  const now = clock.now();
  const row = await repo.findRefreshToken(hashToken(refreshToken));
  if (!row) throw sessionExpired();

  if (row.revokedAt) {
    // An already-used token came back. Inside the grace window it is a tab race;
    // later than that we assume the token was copied and end every session.
    if ((now - row.revokedAt) / 1000 > REFRESH_REUSE_GRACE_S) {
      await repo.revokeAllRefreshTokens(row.userId, now);
    }
    throw sessionExpired();
  }
  if (row.expiresAt <= now) throw sessionExpired();
  if (!(await repo.revokeRefreshToken(row.id, now))) throw sessionExpired(); // lost a race

  const user = await repo.findUserById(row.userId);
  if (!user) throw sessionExpired();
  return startSession(user);
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  const row = await repo.findRefreshToken(hashToken(refreshToken));
  if (row && !row.revokedAt) await repo.revokeRefreshToken(row.id, clock.now());
}

export async function resetPassword({ resetToken, newPassword }) {
  let payload;
  try {
    payload = verifyPurposeToken('password-reset', resetToken);
  } catch {
    throw resetTokenInvalid();
  }

  const user = await repo.findUserById(payload.sub);
  if (!user || payload.pw !== passwordFingerprint(user.passwordHash)) throw resetTokenInvalid();

  const newHash = await hashPassword(newPassword);
  const changed = await repo.changePassword(user.id, user.passwordHash, newHash, clock.now());
  if (!changed) throw resetTokenInvalid();
}

// ---------- Profile and settings ----------
export async function getMe(userId) {
  const user = await repo.findUserById(userId);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Log in to continue.');
  return publicUser(user);
}

export async function updateMe(userId, { name }) {
  return publicUser(await repo.updateUser(userId, { name }));
}

export async function getMySettings(userId) {
  const settings = await repo.findSettings(userId);
  if (!settings) throw new AppError(404, 'NOT_FOUND', 'Settings not found.');
  return publicSettings(settings);
}

export async function updateMySettings(userId, changes) {
  return publicSettings(await repo.updateSettings(userId, changes));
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
