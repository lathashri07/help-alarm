import { bare } from '../../lib/api.js';

const post = (path, body) => bare.post(path, body).then((res) => res.data);

export const requestOtp = (phone, purpose) => post('/auth/otp/request', { phone, purpose });
export const verifyOtp = (phone, purpose, code) =>
  post('/auth/otp/verify', { phone, purpose, code });
export const register = (body) => post('/auth/register', body);
export const login = (phone, password) => post('/auth/login', { phone, password });
export const resetPassword = (resetToken, newPassword) =>
  post('/auth/password/reset', { resetToken, newPassword });
export const logout = () => post('/auth/logout');
