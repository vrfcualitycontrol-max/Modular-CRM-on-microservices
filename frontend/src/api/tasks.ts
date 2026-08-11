import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { CreateTaskDto, Task, TaskFilters, TaskStatus } from '@/types';

// ─── Normalizer ───────────────────────────────────────────────────────────────
// Бэкенд возвращает плоский массив Task[], а фронтенд ожидает { data: Task[], total: number }
function normalizeTasks(raw: any): { data: Task[]; total: number } {
  if (Array.isArray(raw)) {
    return { data: raw, total: raw.length };
  }
  // Already wrapped
  if (raw && Array.isArray(raw.data)) {
    return raw;
  }
  return { data: [], total: 0 };
}

// Маппинг фронтендовых параметров фильтра в бэкендовые
function toBackendParams(filters: TaskFilters) {
  const params: Record<string, any> = {};

  if (filters.status && filters.status !== 'all') {
    // Бэкенд принимает UPPERCASE статусы
    params.status = filters.status.toUpperCase();
  }
  if (filters.priority) {
    params.priority = filters.priority.toUpperCase();
  }
  if (filters.assignedToId) {
    params.assignedToId = filters.assignedToId;
  }
  // Calendar range: from/to → dueDateStart/dueDateEnd
  if (filters.from) params.dueDateStart = filters.from;
  if (filters.to) params.dueDateEnd = filters.to;

  return params;
}

// ─── API object ───────────────────────────────────────────────────────────────
export const tasksApi = {
  list: (filters: TaskFilters = {}) =>
    api.get<any>('/tasks', { params: toBackendParams(filters) }).then((r) => normalizeTasks(r.data)),

  get: (id: string) => api.get<Task>(`/tasks/${id}`).then((r) => r.data),

  create: (dto: CreateTaskDto) => api.post<Task>('/tasks', dto).then((r) => r.data),

  update: (id: string, dto: Partial<CreateTaskDto>) =>
    api.patch<Task>(`/tasks/${id}`, dto).then((r) => r.data),

  complete: (id: string) =>
    api.patch<Task>(`/tasks/${id}/complete`).then((r) => r.data),

  cancel: (id: string) =>
    api.patch<Task>(`/tasks/${id}`, { status: 'CANCELLED' }).then((r) => r.data),

  addComment: (taskId: string, text: string) =>
    api.post(`/tasks/${taskId}/comments`, { text }).then((r) => r.data),

  /** Загружает агрегат по дням — только count, для маркеров на календаре */
  getCalendarSummary: () =>
    api.get<{ date: string; count: number }[]>('/tasks/calendar').then((r) => r.data),
};

// ─── Hooks ────────────────────────────────────────────────────────────────────
export const useTasks = (filters: TaskFilters = {}) =>
  useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => tasksApi.list(filters),
    staleTime: 0,          // всегда свежие данные
    gcTime: 60_000,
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

/**
 * Загружает задачи на месяц — для Calendar View.
 * Возвращает Record<YYYY-MM-DD, Task[]> (сгруппировано по dueDate)
 */
export const useTasksCalendar = (year: number, month: number) => {
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  return useQuery({
    queryKey: ['tasks', 'calendar', year, month],
    queryFn: () =>
      tasksApi.list({ from, to }).then((res) => {
        const map: Record<string, Task[]> = {};
        for (const t of res.data) {
          if (!t.dueDate) continue;
          const day = t.dueDate.slice(0, 10);
          if (!map[day]) map[day] = [];
          map[day].push(t);
        }
        return map;
      }),
    staleTime: 0,
    gcTime: 60_000,
  });
};
