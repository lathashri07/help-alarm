import { generateOtp, hashOtp, hashPassword, otpMatches, verifyPassword } from './secrets.js';

describe('otp helpers', () => {
  it('generates 6-digit codes', () => {
    for (let i = 0; i < 200; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it('matches only the right phone and code', () => {
    const hash = hashOtp('+919876543210', '123456');
    expect(otpMatches('+919876543210', '123456', hash)).toBe(true);
    expect(otpMatches('+919876543210', '123457', hash)).toBe(false);
    expect(otpMatches('+919876543211', '123456', hash)).toBe(false);
  });
});

describe('passwords', () => {
  it('stores a hash, never the password, and verifies it', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toContain('correct horse');
    expect(await verifyPassword('correct horse', hash)).toBe(true);
    expect(await verifyPassword('wrong horse', hash)).toBe(false);
  });
});
