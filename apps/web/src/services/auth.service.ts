import { apiGet, apiPost } from './apiClient';
import type { AuthUser } from '../types';

export type LoginResult = { token: string; user: AuthUser };
export type RegisterInput = {
  email: string;
  password: string;
  fullName: string;
  role: 'EMPLOYEE' | 'DEPARTMENT_MANAGER' | 'HR_MANAGER';
};

export const authService = {
  login: (email: string, password: string) =>
    apiPost<LoginResult>('/auth/login', { email, password }),
  register: (input: RegisterInput) => apiPost<LoginResult>('/auth/register', input),
  guest: () => apiPost<LoginResult>('/auth/guest'),
  me: () => apiGet<AuthUser>('/auth/me'),
  logout: () => apiPost<{ signedOut: boolean }>('/auth/logout'),
  forgotPassword: (email: string) =>
    apiPost<{ message: string; devToken?: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    apiPost<{ reset: boolean }>('/auth/reset-password', { token, password }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiPost<{ changed: boolean }>('/auth/change-password', { currentPassword, newPassword }),
};
