import { Router } from 'express';
import { asyncHandler, strictRateLimit, validate } from '../../../platform/index.js';
import { otpRequestBody, otpVerifyBody, registerBody } from '../schemas.js';
import * as service from '../service.js';

export const basePath = '/';
export const router = Router();

const otpLimiter = strictRateLimit({ windowMs: 15 * 60_000, limit: 10 });
const authLimiter = strictRateLimit({ windowMs: 15 * 60_000, limit: 20 });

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
  asyncHandler(async (req, res) => res.status(201).json(await service.register(req.body))),
);
