import axios from 'axios';
import type { ApiEnvelope, QueryParams } from '../types';

export const TOKEN_KEY = 'hrms.token';
export const GUEST_TOKEN_KEY = 'hrms.guestToken';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(GUEST_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(GUEST_TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('hrms:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<{ error?: { message?: string; details?: unknown } }>(error)) {
    return error.response?.data?.error?.message ?? error.message ?? fallback;
  }
  return fallback;
}

export async function apiGet<T>(
  url: string,
  params?: QueryParams,
  signal?: AbortSignal,
): Promise<ApiEnvelope<T>> {
  const response = await apiClient.get<ApiEnvelope<T>>(url, { params, signal });
  return response.data;
}

export async function apiPost<T>(url: string, body?: unknown): Promise<ApiEnvelope<T>> {
  const response = await apiClient.post<ApiEnvelope<T>>(url, body);
  return response.data;
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<ApiEnvelope<T>> {
  const response = await apiClient.patch<ApiEnvelope<T>>(url, body);
  return response.data;
}

export async function apiDelete<T>(url: string): Promise<ApiEnvelope<T>> {
  const response = await apiClient.delete<ApiEnvelope<T>>(url);
  return response.data;
}
