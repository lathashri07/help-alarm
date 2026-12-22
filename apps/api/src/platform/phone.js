import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { z } from 'zod';

/** Returns the E.164 form (+919876543210), or null if the number is not valid. */
export function toE164(input, defaultCountry = 'IN') {
  const parsed = parsePhoneNumberFromString(String(input).trim(), defaultCountry);
  return parsed?.isValid() ? parsed.number : null;
}

/** zod type: accepts "98765 43210" or "+919876543210", outputs E.164. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Enter your phone number.')
  .transform((value, ctx) => {
    const e164 = toE164(value);
    if (!e164) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid phone number.' });
      return z.NEVER;
    }
    return e164;
  });
