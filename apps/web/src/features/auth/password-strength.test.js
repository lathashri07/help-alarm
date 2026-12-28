import { passwordStrength } from './password-strength.js';

test('strength levels follow the design (board 1.6)', () => {
  expect(passwordStrength('').level).toBe(0);
  expect(passwordStrength('abc').level).toBe(1);
  expect(passwordStrength('abcdefgh').level).toBe(2);
  expect(passwordStrength('Walk2Home!42').level).toBe(3); // the design's own example: "Strong"
  expect(passwordStrength('Walk2Home!42-and-more').level).toBe(4);
});
