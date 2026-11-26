import { asyncHandler, ok } from '../utils/http.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.js';
import * as authService from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  ok(res, await authService.login(input.email, input.password, req.ip), { message: 'Signed in successfully' });
});

export const guest = asyncHandler(async (_req, res) => {
  ok(res, await authService.guestSession(), { message: 'Guest demo session ready' });
});

export const register = asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  ok(res, await authService.register(input), { message: 'Account created' });
});

export const me = asyncHandler(async (req, res) => {
  ok(res, await authService.me(req.user!));
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user!);
  ok(res, { signedOut: true }, { message: 'Signed out successfully' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const input = forgotPasswordSchema.parse(req.body);
  ok(res, await authService.forgotPassword(input.email));
});

export const resetPassword = asyncHandler(async (req, res) => {
  const input = resetPasswordSchema.parse(req.body);
  await authService.resetPassword(input.token, input.password);
  ok(res, { reset: true }, { message: 'Password reset successfully. You can now sign in.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const input = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.user!, input.currentPassword, input.newPassword);
  ok(res, { changed: true }, { message: 'Password changed successfully' });
});
