import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { CreateTaskDto, PaginatedResponse, Task, TaskFilters } from '@/types';

export const tasksApi = {
  list: (filters: TaskFilters = {}) =>
    api.get<PaginatedResponse<Task>>('/tasks', { params: filters }).then((r) => r.data),

  get: (id: string) => api.get<Task>(`/tasks/${id}`).then((r) => r.data),

  create: (dto: CreateTaskDto) => api.post<Task>('/tasks', dto).then((r) => r.data),

  update: (id: string, dto: Partial<CreateTaskDto>) =>
    api.patch<Task>(`/tasks/${id}`, dto).then((r) => r.data),

  complete: (id: string) =>
    api.patch<Task>(`/tasks/${id}/complete`).then((r) => r.data),

  // Бэкенд не имеет эндпоинта /cancel, поэтому используем общий PATCH со статусом CANCELLED
  cancel: (id: string) =>
    api.patch<Task>(`/tasks/${id}`, { status: 'CANCELLED' }).then((r) => r.data),

  addComment: (taskId: string, text: string) =>
    api.post(`/tasks/${taskId}/comments`, { text }).then((r) => r.data),
};

export const useTasks = (filters: TaskFilters = {}) =>
  useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => tasksApi.list(filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

export const useTask = (id: string) =>
  useQuery({
    queryKey: ['tasks', id],
    queryFn: () => tasksApi.get(id),
    enabled: !!id,
  });

export const useCreateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useCompleteTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.complete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useCancelTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.cancel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useUpdateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<CreateTaskDto> }) =>
      tasksApi.update(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};
