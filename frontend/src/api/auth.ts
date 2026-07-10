import { useMutation, useQuery } from '@tanstack/react-query';
import api from './axios';
import type { AuthTokens, LoginDto, User } from '@/types';

export const authApi = {
  login: (dto: LoginDto) =>
    api.post<AuthTokens & { user: User }>('/auth/login', dto).then((r) => r.data),

  me: () =>
    api.get<any>('/auth/me').then((r) => {
      const user = r.data;
      const rawRole = (user.role as string || '').toUpperCase();
      let mappedRole: 'admin' | 'supervisor' | 'collector' | 'viewer' = 'collector';
      if (rawRole === 'ADMIN') {
        mappedRole = 'admin';
      } else if (rawRole === 'MANAGER') {
        mappedRole = 'supervisor';
      } else if (rawRole === 'COLLECTOR') {
        mappedRole = 'collector';
      } else if (rawRole === 'VIEWER') {
        mappedRole = 'viewer';
      }
      return {
        ...user,
        fullName: user.fullName ?? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
        role: mappedRole,
      } as User;
    }),

  logout: () => api.post('/auth/logout').then((r) => r.data),

  refresh: (refreshToken: string) =>
    api.post<AuthTokens>('/auth/refresh', { refreshToken }).then((r) => r.data),

  changePassword: (dto: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', dto).then((r) => r.data),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }).then((r) => r.data),
};

export const useMe = () =>
  useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    staleTime: 5 * 60_000,
    retry: false,
  });

export const useLogin = () =>
  useMutation({
    mutationFn: authApi.login,
  });

export const useChangePassword = () =>
  useMutation({ mutationFn: authApi.changePassword });
