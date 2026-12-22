import { z } from 'zod';
import { phoneSchema } from '../../platform/index.js';

// PASSWORD_RESET is added with the forgot-password flow.
const purpose = z.enum(['SIGNUP']);

export const otpRequestBody = z.object({ phone: phoneSchema, purpose });

export const otpVerifyBody = z.object({
  phone: phoneSchema,
  purpose,
  code: z.string().regex(/^\d{6}$/, 'The code has 6 digits.'),
});

export const registerBody = z.object({
  signupToken: z.string().min(1),
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  // bcrypt only reads the first 72 bytes, so longer passwords would be silently cut.
  password: z.string().min(8, 'Use at least 8 characters.').max(72, 'Use at most 72 characters.'),
});
