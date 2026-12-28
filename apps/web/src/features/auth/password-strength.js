export function passwordStrength(password) {
  if (!password) return { level: 0, label: 'At least 8 characters, with a number and a symbol.' };
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if (password.length < 8) return { level: 1, label: 'Too short. Use at least 8 characters.' };
  if (!hasNumber || !hasSymbol) return { level: 2, label: 'Fair. Add a number and a symbol.' };
  if (password.length < 14) {
    return { level: 3, label: 'Strong. At least 8 characters, with a number and a symbol.' };
  }
  return { level: 4, label: 'Very strong.' };
}
