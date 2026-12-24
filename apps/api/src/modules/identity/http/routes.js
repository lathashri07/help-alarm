import { Router } from 'express';
import {
  asyncHandler,
  config,
  requireAuth,
  strictRateLimit,
  validate,
} from '../../../platform/index.js';
import {
  loginBody,
  otpRequestBody,
  otpVerifyBody,
  registerBody,
  updateMeBody,
  updateSettingsBody,
  resetPasswordBody,
} from '../schemas.js';
import * as service from '../service.js';

export const basePath = '/';
export const router = Router();

const otpLimiter = strictRateLimit({ windowMs: 15 * 60_000, limit: 10 });
const authLimiter = strictRateLimit({ windowMs: 15 * 60_000, limit: 20 });

// The refresh token travels only in this cookie, and only to /api/auth/*.
const COOKIE = 'ha_refresh';
const cookieOptions = {
  httpOnly: true, // JavaScript cannot read it
  secure: config.NODE_ENV === 'production', // HTTPS only in production
  sameSite: 'strict',
  path: '/api/auth',
};
const setRefreshCookie = (res, token, expires) =>
  res.cookie(COOKIE, token, { ...cookieOptions, expires });
const clearRefreshCookie = (res) => res.clearCookie(COOKIE, cookieOptions);

function sendSession(res, session, status = 200) {
  setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
  res.status(status).json({ user: session.user, accessToken: session.accessToken });
}

// ---- Sign-up ----
router.post(
  '/auth/otp/request',
  otpLimiter,
  validate({ body: otpRequestBody }),
  asyncHandler(async (req, res) => res.json(await service.requestOtp(req.body))),
);

router.post(
  '/auth/otp/verify',
  otpLimiter,
  validate({ body: otpVerifyBody }),
  asyncHandler(async (req, res) => res.json(await service.verifyOtp(req.body))),
);

router.post(
  '/auth/register',
  authLimiter,
  validate({ body: registerBody }),
  asyncHandler(async (req, res) => sendSession(res, await service.register(req.body), 201)),
);

// ---- Sessions ----
router.post(
  '/auth/login',
  authLimiter,
  validate({ body: loginBody }),
  asyncHandler(async (req, res) => sendSession(res, await service.login(req.body))),
);

router.post(
  '/auth/refresh',
  authLimiter,
  asyncHandler(async (req, res) => {
    try {
      sendSession(res, await service.refreshSession(req.cookies?.[COOKIE]));
    } catch (err) {
      clearRefreshCookie(res); // a dead cookie should not keep being sent
      throw err;
    }
  }),
);

// Works even when the access token has already expired, so logout never gets stuck.
router.post(
  '/auth/logout',
  asyncHandler(async (req, res) => {
    await service.logout(req.cookies?.[COOKIE]);
    clearRefreshCookie(res);
    res.status(204).end();
  }),
);

// ---- Profile and settings (the user id comes from the token, never from the body) ----
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => res.json(await service.getMe(req.user.id))),
);

router.patch(
  '/me',
  requireAuth,
  validate({ body: updateMeBody }),
  asyncHandler(async (req, res) => res.json(await service.updateMe(req.user.id, req.body))),
);

router.get(
  '/me/settings',
  requireAuth,
  asyncHandler(async (req, res) => res.json(await service.getMySettings(req.user.id))),
);

router.patch(
  '/me/settings',
  requireAuth,
  validate({ body: updateSettingsBody }),
  asyncHandler(async (req, res) => res.json(await service.updateMySettings(req.user.id, req.body))),
);

router.post(
  '/auth/password/reset',
  authLimiter,
  validate({ body: resetPasswordBody }),
  asyncHandler(async (req, res) => {
    await service.resetPassword(req.body);
    res.status(204).end(); // the user logs in again with the new password
  }),
);
