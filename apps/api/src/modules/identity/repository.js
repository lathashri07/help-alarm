// The ONLY file that touches the identity module's tables.
import { getDb } from '../../platform/index.js';

export const findUserByPhone = (phoneE164) => getDb().user.findUnique({ where: { phoneE164 } });
export const findUserById = (id) => getDb().user.findUnique({ where: { id } });
export const findSettings = (userId) => getDb().userSettings.findUnique({ where: { userId } });

export const latestChallenge = (phoneE164, purpose) =>
  getDb().otpChallenge.findFirst({ where: { phoneE164, purpose }, orderBy: { createdAt: 'desc' } });

export const countChallengesSince = (phoneE164, purpose, since) =>
  getDb().otpChallenge.count({ where: { phoneE164, purpose, createdAt: { gte: since } } });

export const createChallenge = (data) => getDb().otpChallenge.create({ data });

/**
 * Counts one guess. The "attempts < max" condition is checked inside the UPDATE itself,
 * so two simultaneous guesses cannot both slip past the limit.
 */
export async function recordAttempt(id, maxAttempts) {
  const result = await getDb().otpChallenge.updateMany({
    where: { id, consumedAt: null, attempts: { lt: maxAttempts } },
    data: { attempts: { increment: 1 } },
  });
  return result.count === 1;
}

/** Marks a code as used. Returns false if another request got there first. */
export async function consumeChallenge(id, at) {
  const result = await getDb().otpChallenge.updateMany({
    where: { id, consumedAt: null },
    data: { consumedAt: at },
  });
  return result.count === 1;
}

/** The user and their default settings are created together or not at all. */
export const createUserWithSettings = ({ phoneE164, name, passwordHash, verifiedAt }) =>
  getDb().user.create({
    data: { phoneE164, name, passwordHash, phoneVerifiedAt: verifiedAt, settings: { create: {} } },
  });

export const createRefreshToken = (data) => getDb().refreshToken.create({ data });
export const findRefreshToken = (tokenHash) =>
  getDb().refreshToken.findUnique({ where: { tokenHash } });

/** Revokes one token. Returns false if it was already revoked (another request won). */
export async function revokeRefreshToken(id, at) {
  const result = await getDb().refreshToken.updateMany({
    where: { id, revokedAt: null },
    data: { revokedAt: at },
  });
  return result.count === 1;
}

export const revokeAllRefreshTokens = (userId, at) =>
  getDb().refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: at } });

export const updateUser = (id, data) => getDb().user.update({ where: { id }, data });

export const updateSettings = (userId, data) =>
  getDb().userSettings.upsert({ where: { userId }, update: data, create: { userId, ...data } });

/**
 * Sets a new password only if the old one is still in place, and ends every session,
 * all in one transaction. Returns false if someone else changed the password first.
 */
export function changePassword(userId, oldHash, newHash, at) {
  return getDb().$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: userId, passwordHash: oldHash },
      data: { passwordHash: newHash },
    });
    if (result.count !== 1) return false;
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: at },
    });
    return true;
  });
}
