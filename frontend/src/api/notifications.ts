import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { Notification, PaginatedResponse } from '@/types';

export const notificationsApi = {
  list: (params?: { page?: number; limit?: number; isRead?: boolean }) =>
    api
      .get<PaginatedResponse<Notification>>('/notifications', { params })
      .then((r) => r.data),

  markRead: (id: string) =>
    api.patch<Notification>(`/notifications/${id}/read`).then((r) => r.data),

  markAllRead: () =>
    api.patch('/notifications/read-all').then((r) => r.data),

  getUnreadCount: () =>
    api.get<{ count: number }>('/notifications/unread-count').then((r) => r.data),

  getSettings: () =>
    api.get<{ emailEnabled: boolean; taskReminders: boolean; ptpReminders: boolean }>('/notifications/settings').then((r) => r.data),

  updateSettings: (dto: { emailEnabled?: boolean; taskReminders?: boolean; ptpReminders?: boolean }) =>
    api.patch('/notifications/settings', dto).then((r) => r.data),
};

export const useNotifications = (params?: { page?: number; limit?: number; isRead?: boolean }) =>
  useQuery({
    queryKey: ['notifications', params],
    queryFn: () => notificationsApi.list(params),
    staleTime: 30_000,
  });

export const useUnreadCount = () =>
  useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationsApi.getUnreadCount,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export const useMarkAllRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export const useNotificationSettings = () =>
  useQuery({
    queryKey: ['notifications', 'settings'],
    queryFn: notificationsApi.getSettings,
  });

export const useUpdateNotificationSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.updateSettings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications', 'settings'] });
    },
  });
};
