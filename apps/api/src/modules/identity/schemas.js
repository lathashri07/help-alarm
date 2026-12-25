import { z } from 'zod';
import { phoneSchema } from '../../platform/index.js';

const purpose = z.enum(['SIGNUP', 'PASSWORD_RESET']);

// bcrypt only reads the first 72 bytes, so longer passwords would be silently cut.
const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.');

export const otpRequestBody = z.object({ phone: phoneSchema, purpose });

export const otpVerifyBody = z.object({
  phone: phoneSchema,
  purpose,
  code: z.string().regex(/^\d{6}$/, 'The code has 6 digits.'),
});

export const CURRENT_PRIVACY_VERSION = '1';

export const registerBody = z.object({
  signupToken: z.string().min(1),
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  password: passwordSchema,
  privacyVersion: z.literal(CURRENT_PRIVACY_VERSION, {
    errorMap: () => ({ message: 'Accept the Privacy Notice and Terms to continue.' }),
  }),
});

export const resetPasswordBody = z.object({
  resetToken: z.string().min(1),
  newPassword: passwordSchema,
});

export const loginBody = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Enter your password.').max(72),
});

// .strict() rejects unknown keys, so a body like { userId: "someone-else" } is an error, not ignored.
export const updateMeBody = z
  .object({ name: z.string().trim().min(1, 'Enter your name.').max(80) })
  .strict();

// Ranges for cancel window and grace are my assumption; ack window is 1 to 10 min (Phase 3).
export const updateSettingsBody = z
  .object({
    cancelWindowS: z.number().int().min(5).max(30),
    ackWindowS: z.number().int().min(60).max(600),
    graceS: z.number().int().min(30).max(120),
    alarmDuringCountdown: z.boolean(),
    notifyTogether: z.boolean(),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Send at least one setting to change.');
