import { toE164 } from './phone.js';

describe('toE164', () => {
  it('normalises Indian numbers', () => {
    expect(toE164('98765 43210')).toBe('+919876543210');
    expect(toE164('+919876543210')).toBe('+919876543210');
  });

  it('rejects numbers that are not valid', () => {
    expect(toE164('+91 12345')).toBeNull();
    expect(toE164('abc')).toBeNull();
  });
});
