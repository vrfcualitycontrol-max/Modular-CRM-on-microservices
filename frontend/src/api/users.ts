import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { User } from '@/types';

export const usersApi = {
  list: () =>
    api.get<User[]>('/users').then((r) => r.data),

  get: (id: string) =>
    api.get<User>(`/users/${id}`).then((r) => r.data),

  update: (id: string, dto: Partial<Omit<User, 'id'>>) =>
    api.patch<User>(`/users/${id}`, dto).then((r) => r.data),

  deactivate: (id: string) =>
    api.patch<User>(`/users/${id}/deactivate`).then((r) => r.data),
};

export const useUsers = () =>
  useQuery({
    queryKey: ['users'],
    queryFn: usersApi.list,
  });

export const useUser = (id: string) =>
  useQuery({
    queryKey: ['users', id],
    queryFn: () => usersApi.get(id),
    enabled: !!id,
  });

export const useUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<Omit<User, 'id'>> }) =>
      usersApi.update(id, dto),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['users', variables.id] });
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useDeactivateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deactivate,
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ['users', id] });
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
};
