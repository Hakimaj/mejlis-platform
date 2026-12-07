import { api } from '@/api/client';
import type { Role, User } from '@/types';
import type { DevLoginInput, LoginInput, LoginResponse, Session } from '@/types/api';

export const authApi = {
  login: (input: LoginInput) => api.post<LoginResponse>('/auth/login', input),
  verifyTwoFactor: (input: { challengeId: string; code: string }) =>
    api.post<Session>('/auth/2fa', input),
  refresh: (refreshToken: string) => api.post<Session>('/auth/refresh', { refreshToken }),
  logout: () => api.post<void>('/auth/logout'),
  me: () => api.get<User>('/me'),
  devLogin: (input: DevLoginInput) => api.post<Session>('/auth/dev-login', input),
  devUsers: () => api.get<{ role: Role; name: string; email: string }[]>('/auth/dev-users'),
  forgotPassword: (identifier: string) => api.post<{ sent: boolean }>('/auth/forgot-password', { identifier }),
  resetPassword: (input: { token: string; password: string }) =>
    api.post<{ reset: boolean }>('/auth/reset-password', input),
};
