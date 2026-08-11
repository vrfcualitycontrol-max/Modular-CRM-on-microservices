import React, { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  CalendarDays,
  List,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTasks, useCreateTask, useCompleteTask, useCancelTask, useTasksCalendar } from '@/api/tasks';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { CreateTaskDto, Task, TaskType, TaskPriority, TaskStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SkeletonCard } from '@/components/ui/skeleton';

// ─── Configs ─────────────────────────────────────────────────────────────────

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; variant: 'danger' | 'warning' | 'info' | 'secondary' }> = {
  urgent: { label: '🔴 Срочно', variant: 'danger' },
  high: { label: '🟠 Высокий', variant: 'warning' },
  medium: { label: '🔵 Средний', variant: 'info' },
  low: { label: '⚪ Низкий', variant: 'secondary' },
  // uppercase aliases (from backend)
  URGENT: { label: '🔴 Срочно', variant: 'danger' },
  HIGH: { label: '🟠 Высокий', variant: 'warning' },
  MEDIUM: { label: '🔵 Средний', variant: 'info' },
  LOW: { label: '⚪ Низкий', variant: 'secondary' },
};

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: 'Ожидает', icon: Clock, color: 'text-[hsl(var(--warning))]' },
  in_progress: { label: 'В работе', icon: AlertCircle, color: 'text-[hsl(var(--primary))]' },
  completed: { label: 'Выполнена', icon: CheckCircle2, color: 'text-[hsl(var(--success))]' },
  cancelled: { label: 'Отменена', icon: XCircle, color: 'text-[hsl(var(--fg-muted))]' },
  overdue: { label: 'Просрочена', icon: AlertCircle, color: 'text-[hsl(var(--danger))]' },
  OVERDUE: { label: 'Просрочена', icon: AlertCircle, color: 'text-[hsl(var(--danger))]' },
  PENDING: { label: 'Ожидает', icon: Clock, color: 'text-[hsl(var(--warning))]' },
  IN_PROGRESS: { label: 'В работе', icon: AlertCircle, color: 'text-[hsl(var(--primary))]' },
  COMPLETED: { label: 'Выполнена', icon: CheckCircle2, color: 'text-[hsl(var(--success))]' },
  CANCELLED: { label: 'Отменена', icon: XCircle, color: 'text-[hsl(var(--fg-muted))]' },
};

const TYPE_LABELS: Record<string, string> = {
  call: '📞 Звонок',
  meeting: '🤝 Встреча',
  document: '📄 Документ',
  email: '📧 Email',
  sms: '💬 SMS',
  // uppercase aliases (from backend)
  CALL: '📞 Звонок',
  MEETING: '🤝 Встреча',
  DOCUMENT: '📄 Документ',
  EMAIL: '📧 Email',
  SMS: '💬 SMS',
};

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

// ─── Schema ───────────────────────────────────────────────────────────────────

const createSchema = z.object({
  type: z.enum(['call', 'meeting', 'document', 'email', 'sms']),
  description: z.string().min(3, 'Минимум 3 символа'),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().min(1, 'Укажите срок'),
});

type CreateForm = z.infer<typeof createSchema>;

// ─── Task Card (list view) ────────────────────────────────────────────────────

function TaskListItem({ task, onComplete, onCancel }: {
  task: Task;
  onComplete: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const status = STATUS_CONFIG[task.status] || { label: 'Неизвестно', icon: AlertCircle, color: 'text-gray-500' };
  const priority = PRIORITY_CONFIG[task.priority] || { label: 'Обычный', variant: 'secondary' };
  const StatusIcon = status.icon;
  const isOverdue = (task.status === 'pending' || task.status === 'PENDING' || task.status === 'overdue' || task.status === 'OVERDUE') && new Date(task.dueDate) < new Date();
  const canAct = ['pending', 'PENDING', 'in_progress', 'IN_PROGRESS'].includes(task.status);

  return (
    <Card className={`transition-all ${task.status === 'completed' || task.status === 'COMPLETED' ? 'opacity-60' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <StatusIcon className={`h-5 w-5 shrink-0 mt-0.5 ${status.color}`} />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start gap-2 mb-1.5">
              <span className="text-xs text-[hsl(var(--fg-muted))] font-medium">
                {TYPE_LABELS[task.type] || task.type}
              </span>
              <Badge variant={priority.variant} className="text-[10px]">
                {priority.label}
              </Badge>
              {isOverdue && (
                <Badge variant="danger" className="text-[10px]">⚠ Просрочена</Badge>
              )}
            </div>
            <p className="text-sm font-medium text-[hsl(var(--fg))] leading-snug">
              {task.description || task.title}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-[hsl(var(--fg-muted))]">
              {task.debtor && <span>👤 {task.debtor.fullName}</span>}
              <span>🗓 Срок: {formatDate(task.dueDate)}</span>
              {task.assignedUser && <span>👨‍💼 {task.assignedUser.fullName}</span>}
              <span className="text-[hsl(var(--fg-subtle))]">Создана: {formatDateTime(task.createdAt)}</span>
            </div>
          </div>

          {canAct && (
            <div className="flex gap-2 shrink-0">
              <Button
                variant="success"
                size="xs"
                onClick={() => onComplete(task.id)}
                id={`complete-task-${task.id}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Выполнить</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onCancel(task.id)}
                className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--danger))]"
                title="Отменить"
                id={`cancel-task-${task.id}`}
              >
                <XCircle className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Calendar View ────────────────────────────────────────────────────────────

function getStatusDot(tasks: Task[]) {
  if (tasks.some(t => t.status === 'overdue' || t.status === 'OVERDUE')) return 'bg-[hsl(var(--danger))]';
  if (tasks.some(t => (t.status === 'pending' || t.status === 'PENDING') && new Date(t.dueDate) < new Date())) return 'bg-[hsl(var(--danger))]';
  if (tasks.some(t => t.status === 'pending' || t.status === 'PENDING' || t.status === 'in_progress' || t.status === 'IN_PROGRESS')) return 'bg-[hsl(var(--warning))]';
  if (tasks.every(t => t.status === 'completed' || t.status === 'COMPLETED')) return 'bg-[hsl(var(--success))]';
  return 'bg-[hsl(var(--fg-subtle))]';
}

function CalendarView({ onComplete, onCancel }: {
  onComplete: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const today = new Date();
  const [viewDate, setViewDate] = useState({ year: today.getFullYear(), month: today.getMonth() + 1 });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { data: taskMap, isLoading } = useTasksCalendar(viewDate.year, viewDate.month);

  const prevMonth = useCallback(() => {
    setViewDate(v => {
      if (v.month === 1) return { year: v.year - 1, month: 12 };
      return { ...v, month: v.month - 1 };
    });
    setSelectedDay(null);
  }, []);

  const nextMonth = useCallback(() => {
    setViewDate(v => {
      if (v.month === 12) return { year: v.year + 1, month: 1 };
      return { ...v, month: v.month + 1 };
    });
    setSelectedDay(null);
  }, []);

  const goToToday = useCallback(() => {
    setViewDate({ year: today.getFullYear(), month: today.getMonth() + 1 });
    const key = today.toISOString().slice(0, 10);
    setSelectedDay(key);
  }, [today]);

  // Build calendar grid
  const firstDay = new Date(viewDate.year, viewDate.month - 1, 1);
  // Monday-based: 0=Mon … 6=Sun
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewDate.year, viewDate.month, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const todayStr = today.toISOString().slice(0, 10);
  const selectedTasks = selectedDay ? (taskMap?.[selectedDay] ?? []) : null;

  // Stats for current month
  const allTasks = taskMap ? Object.values(taskMap).flat() : [];
  const pendingCount = allTasks.filter(t => t.status === 'pending' || t.status === 'PENDING').length;
  const overdueCount = allTasks.filter(t => t.status === 'overdue' || t.status === 'OVERDUE' ||
    ((t.status === 'pending' || t.status === 'PENDING') && new Date(t.dueDate) < today)).length;

  return (
    <div className="space-y-4">
      {/* Calendar header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded-lg hover:bg-[hsl(var(--bg-secondary))] transition-colors"
            aria-label="Предыдущий месяц"
          >
            <ChevronLeft className="h-4 w-4 text-[hsl(var(--fg-muted))]" />
          </button>
          <h2 className="text-base font-semibold text-[hsl(var(--fg))] min-w-36 text-center">
            {MONTH_NAMES[viewDate.month - 1]} {viewDate.year}
          </h2>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded-lg hover:bg-[hsl(var(--bg-secondary))] transition-colors"
            aria-label="Следующий месяц"
          >
            <ChevronRight className="h-4 w-4 text-[hsl(var(--fg-muted))]" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick stats */}
          {!isLoading && allTasks.length > 0 && (
            <div className="flex items-center gap-3 text-xs text-[hsl(var(--fg-muted))]">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[hsl(var(--warning))] inline-block" />
                {pendingCount} в ожидании
              </span>
              {overdueCount > 0 && (
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[hsl(var(--danger))] inline-block" />
                  {overdueCount} просрочено
                </span>
              )}
            </div>
          )}
          <Button variant="outline" size="sm" onClick={goToToday}>Сегодня</Button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d, idx) => (
          <div
            key={d}
            className={`text-center text-xs font-medium py-1 ${idx >= 5 ? 'text-[hsl(var(--danger)/0.7)]' : 'text-[hsl(var(--fg-subtle))]'}`}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      {isLoading ? (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-[hsl(var(--bg-secondary))] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Календарь задач">
          {Array.from({ length: totalCells }).map((_, i) => {
            const dayNum = i - startOffset + 1;
            const isWeekend = (i % 7) >= 5;
            if (dayNum < 1 || dayNum > daysInMonth) {
              return <div key={i} className="h-16 rounded-lg" />;
            }
            const dayStr = `${viewDate.year}-${String(viewDate.month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dayTasks = taskMap?.[dayStr] ?? [];
            const isToday = dayStr === todayStr;
            const isSelected = dayStr === selectedDay;
            const isPast = dayStr < todayStr;

            return (
              <button
                key={i}
                role="gridcell"
                aria-label={`${dayNum} ${MONTH_NAMES[viewDate.month - 1]}, ${dayTasks.length} задач`}
                aria-pressed={isSelected}
                onClick={() => setSelectedDay(isSelected ? null : dayStr)}
                className={`h-16 rounded-lg p-1.5 text-left transition-all border relative ${
                  isSelected
                    ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.1)] shadow-sm'
                    : isToday
                    ? 'border-[hsl(var(--primary)/0.5)] bg-[hsl(var(--primary)/0.04)]'
                    : isPast && dayTasks.length === 0
                    ? 'border-[hsl(var(--border)/0.5)] opacity-50'
                    : isWeekend
                    ? 'border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary)/0.4)] hover:border-[hsl(var(--primary)/0.3)]'
                    : 'border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.3)] hover:bg-[hsl(var(--bg-secondary))]'
                }`}
              >
                <span className={`text-xs font-semibold block leading-none ${
                  isToday
                    ? 'bg-[hsl(var(--primary))] text-white w-5 h-5 rounded-full flex items-center justify-center'
                    : isWeekend
                    ? 'text-[hsl(var(--danger)/0.6)]'
                    : 'text-[hsl(var(--fg-muted))]'
                }`}>
                  {dayNum}
                </span>
                {dayTasks.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-0.5 items-center">
                    <span
                      className={`inline-block w-2 h-2 rounded-full shrink-0 ${getStatusDot(dayTasks)}`}
                    />
                    <span className="text-[9px] text-[hsl(var(--fg-subtle))] leading-none">
                      {dayTasks.length}
                    </span>
                    {/* Show type icons for up to 2 tasks */}
                    <span className="text-[9px] leading-none opacity-60 truncate max-w-[40px]">
                      {dayTasks.slice(0, 2).map(t => TYPE_LABELS[t.type]?.split(' ')[0]).join('')}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Selected day tasks panel */}
      {selectedDay && (
        <div className="border border-[hsl(var(--border))] rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))] flex items-center justify-between">
            <p className="text-sm font-semibold text-[hsl(var(--fg))]">
              {new Date(selectedDay + 'T00:00:00').toLocaleDateString('ru-RU', {
                day: 'numeric', month: 'long', year: 'numeric', weekday: 'long',
              })}
            </p>
            <button
              onClick={() => setSelectedDay(null)}
              className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--fg))] transition-colors p-0.5"
              aria-label="Закрыть"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-2">
            {!selectedTasks || selectedTasks.length === 0 ? (
              <div className="py-6 text-center">
                <CalendarDays className="h-8 w-8 text-[hsl(var(--fg-subtle))] mx-auto mb-2" />
                <p className="text-sm text-[hsl(var(--fg-muted))]">Нет задач на этот день</p>
              </div>
            ) : (
              selectedTasks.map(task => {
                const cfg = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.pending;
                const Icon = cfg.icon;
                const priority = PRIORITY_CONFIG[task.priority];
                const canAct = task.status === 'pending' || task.status === 'in_progress' ||
                  task.status === 'PENDING' || task.status === 'IN_PROGRESS';
                return (
                  <div key={task.id} className="flex items-start gap-3 py-2.5 px-3 rounded-lg hover:bg-[hsl(var(--bg-secondary))] transition-colors border border-transparent hover:border-[hsl(var(--border))]">
                    <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${cfg.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-xs text-[hsl(var(--fg-muted))]">{TYPE_LABELS[task.type] ?? task.type}</span>
                        {priority && <Badge variant={priority.variant} className="text-[10px] py-0">{priority.label}</Badge>}
                      </div>
                      <p className="text-sm text-[hsl(var(--fg))] leading-snug truncate">{task.description}</p>
                      {task.debtor && (
                        <p className="text-xs text-[hsl(var(--fg-subtle))] mt-0.5">👤 {task.debtor.fullName}</p>
                      )}
                    </div>
                    {canAct && (
                      <div className="flex gap-1.5 shrink-0">
                        <Button
                          variant="success"
                          size="xs"
                          onClick={(e) => { e.stopPropagation(); onComplete(task.id); }}
                          id={`cal-complete-${task.id}`}
                          title="Выполнить"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => { e.stopPropagation(); onCancel(task.id); }}
                          id={`cal-cancel-${task.id}`}
                          className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--danger))]"
                          title="Отменить"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  // 'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, isFetching } = useTasks({
    status: statusFilter === 'all' ? undefined : statusFilter,
  });
  const createTask = useCreateTask();
  const completeTask = useCompleteTask();
  const cancelTask = useCancelTask();

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { type: 'call', priority: 'medium', description: '' },
  });

  const onCreateSubmit = useCallback((form: CreateForm) => {
    const dto: CreateTaskDto = {
      ...form,
      // Бэкенд требует title (обязательное), приоритет и тип — в UPPERCASE
      title: form.description,
      priority: form.priority.toUpperCase() as TaskPriority,
      type: form.type.toUpperCase() as TaskType,
    };
    createTask.mutate(dto, {
      onSuccess: () => {
        toast.success('Задача создана');
        setCreateOpen(false);
        reset();
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg ? String(msg) : 'Ошибка при создании задачи');
      },
    });
  }, [createTask, reset]);

  const handleComplete = useCallback((id: string) => {
    completeTask.mutate(id, {
      onSuccess: () => toast.success('Задача выполнена'),
    });
  }, [completeTask]);

  const handleCancel = useCallback((id: string) => {
    cancelTask.mutate(id);
  }, [cancelTask]);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Задачи</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {viewMode === 'list'
              ? isFetching
                ? 'Обновление…'
                : data
                ? `Показано: ${data.data.length} из ${data.total}`
                : 'Загрузка…'
              : 'Календарный вид'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-[hsl(var(--border))] overflow-hidden" role="group" aria-label="Режим отображения">
            <button
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-all ${
                viewMode === 'list'
                  ? 'bg-[hsl(var(--primary))] text-white'
                  : 'text-[hsl(var(--fg-muted))] hover:bg-[hsl(var(--bg-secondary))]'
              }`}
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Список</span>
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              aria-pressed={viewMode === 'calendar'}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-all border-l border-[hsl(var(--border))] ${
                viewMode === 'calendar'
                  ? 'bg-[hsl(var(--primary))] text-white'
                  : 'text-[hsl(var(--fg-muted))] hover:bg-[hsl(var(--bg-secondary))]'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              <span className="hidden sm:inline">Календарь</span>
            </button>
          </div>

          <Button id="create-task-btn" onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Создать задачу
          </Button>
        </div>
      </div>

      {/* Calendar view */}
      {viewMode === 'calendar' ? (
        <CalendarView onComplete={handleComplete} onCancel={handleCancel} />
      ) : (
        <>
          {/* Status tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Фильтр по статусу">
            {[
              { value: 'all', label: 'Все' },
              { value: 'pending', label: 'Ожидают' },
              { value: 'in_progress', label: 'В работе' },
              { value: 'completed', label: 'Выполнены' },
              { value: 'overdue', label: 'Просрочены' },
            ].map((tab) => (
              <button
                key={tab.value}
                role="tab"
                aria-selected={statusFilter === tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all border ${
                  statusFilter === tab.value
                    ? 'bg-[hsl(var(--primary))] text-white border-[hsl(var(--primary))]'
                    : 'border-[hsl(var(--border))] text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))] hover:bg-[hsl(var(--bg-secondary))]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tasks list */}
          {isLoading ? (
            <div className="space-y-3" aria-label="Загрузка задач">
              {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : data?.data.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <CheckCircle2 className="h-12 w-12 text-[hsl(var(--fg-subtle))] mx-auto mb-4" />
                <p className="text-sm text-[hsl(var(--fg-muted))]">Задачи не найдены</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3" role="list" aria-label="Список задач">
              {data?.data.map((task) => (
                <div key={task.id} role="listitem">
                  <TaskListItem
                    task={task}
                    onComplete={handleComplete}
                    onCancel={handleCancel}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Создать задачу</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreateSubmit)}>
            <DialogBody className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Тип задачи</Label>
                  <Select defaultValue="call" onValueChange={(v) => setValue('type', v as TaskType)}>
                    <SelectTrigger id="task-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="call">📞 Звонок</SelectItem>
                      <SelectItem value="email">📧 Email</SelectItem>
                      <SelectItem value="sms">💬 SMS</SelectItem>
                      <SelectItem value="meeting">🤝 Встреча</SelectItem>
                      <SelectItem value="document">📄 Документ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Приоритет</Label>
                  <Select defaultValue="medium" onValueChange={(v) => setValue('priority', v as TaskPriority)}>
                    <SelectTrigger id="task-priority"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">🔴 Высокий</SelectItem>
                      <SelectItem value="medium">🔵 Средний</SelectItem>
                      <SelectItem value="low">⚪ Низкий</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-description">Описание *</Label>
                <Textarea
                  id="task-description"
                  placeholder="Описание задачи…"
                  rows={3}
                  error={errors.description?.message}
                  {...register('description')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-dueDate">Срок выполнения *</Label>
                <Input
                  id="task-dueDate"
                  type="datetime-local"
                  error={errors.dueDate?.message}
                  {...register('dueDate')}
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Отмена</Button>
              <Button type="submit" loading={createTask.isPending}>Создать</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
