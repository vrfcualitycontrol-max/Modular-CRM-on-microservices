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

/** Загружает задачи на месяц — для Calendar View. Возвращает Record<YYYY-MM-DD, Task[]> */
export const useTasksCalendar = (year: number, month: number) => {
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const to = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

  return useQuery({
    queryKey: ['tasks', 'calendar', year, month],
    queryFn: () =>
      tasksApi.list({ from, to, limit: 200 }).then((res) => {
        const map: Record<string, Task[]> = {};
        for (const t of res.data) {
          const day = t.dueDate.slice(0, 10);
          if (!map[day]) map[day] = [];
          map[day].push(t);
        }
        return map;
      }),
    staleTime: 30_000,
  });
};
