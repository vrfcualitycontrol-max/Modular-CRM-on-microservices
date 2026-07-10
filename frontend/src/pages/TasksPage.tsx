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
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTasks, useCreateTask, useCompleteTask, useCancelTask } from '@/api/tasks';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { CreateTaskDto, TaskType, TaskPriority, TaskStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SkeletonCard } from '@/components/ui/skeleton';

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; variant: 'danger' | 'warning' | 'info' | 'secondary' }> = {
  urgent: { label: '🔴 Срочно', variant: 'danger' },
  high: { label: '🟠 Высокий', variant: 'warning' },
  medium: { label: '🔵 Средний', variant: 'info' },
  low: { label: '⚪ Низкий', variant: 'secondary' },
};

const STATUS_CONFIG: Record<TaskStatus, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: 'Ожидает', icon: Clock, color: 'text-[hsl(var(--warning))]' },
  in_progress: { label: 'В работе', icon: AlertCircle, color: 'text-[hsl(var(--primary))]' },
  completed: { label: 'Выполнена', icon: CheckCircle2, color: 'text-[hsl(var(--success))]' },
  cancelled: { label: 'Отменена', icon: XCircle, color: 'text-[hsl(var(--fg-muted))]' },
  overdue: { label: 'Просрочена', icon: AlertCircle, color: 'text-[hsl(var(--danger))]' },
  OVERDUE: { label: 'Просрочена', icon: AlertCircle, color: 'text-[hsl(var(--danger))]' },
};

const TYPE_LABELS: Record<TaskType, string> = {
  call: '📞 Звонок',
  meeting: '🤝 Встреча',
  document: '📄 Документ',
  payment: '💳 Оплата',
  other: '📋 Прочее',
  email: '📧 Email',
  sms: '💬 SMS',
};

const createSchema = z.object({
  type: z.enum(['call', 'meeting', 'document', 'payment', 'other', 'email', 'sms']),
  description: z.string().min(3, 'Минимум 3 символа'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  dueDate: z.string().min(1, 'Укажите срок'),
});

type CreateForm = z.infer<typeof createSchema>;

export default function TasksPage() {
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading } = useTasks({
    status: statusFilter === 'all' ? undefined : (statusFilter as TaskStatus),
    limit: 50,
  });
  const createTask = useCreateTask();
  const completeTask = useCompleteTask();
  const cancelTask = useCancelTask();

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { type: 'call', priority: 'medium', description: '' },
  });

  const onCreateSubmit = useCallback((form: CreateForm) => {
    const dto: CreateTaskDto = { ...form };
    createTask.mutate(dto, {
      onSuccess: () => {
        toast.success('Задача создана');
        setCreateOpen(false);
        reset();
      },
      onError: () => toast.error('Ошибка при создании задачи'),
    });
  }, [createTask, reset]);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Задачи</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {data ? `Показано: ${data.data.length} из ${data.total}` : 'Загрузка…'}
          </p>
        </div>
        <Button id="create-task-btn" onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Создать задачу
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { value: 'all', label: 'Все' },
          { value: 'pending', label: 'Ожидают' },
          { value: 'in_progress', label: 'В работе' },
          { value: 'completed', label: 'Выполнены' },
        ].map((tab) => (
          <button
            key={tab.value}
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
        <div className="space-y-3">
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
        <div className="space-y-3">
          {data?.data.map((task) => {
            const status = STATUS_CONFIG[task.status];
            const priority = PRIORITY_CONFIG[task.priority];
            const StatusIcon = status.icon;
            const isOverdue = task.status === 'pending' && new Date(task.dueDate) < new Date();

            return (
              <Card
                key={task.id}
                className={`transition-all ${task.status === 'completed' ? 'opacity-60' : ''}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <StatusIcon className={`h-5 w-5 shrink-0 mt-0.5 ${status.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start gap-2 mb-1.5">
                        <span className="text-xs text-[hsl(var(--fg-muted))] font-medium">
                          {TYPE_LABELS[task.type]}
                        </span>
                        <Badge variant={priority.variant} className="text-[10px]">
                          {priority.label}
                        </Badge>
                        {isOverdue && (
                          <Badge variant="danger" className="text-[10px]">⚠ Просрочена</Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[hsl(var(--fg))] leading-snug">
                        {task.description}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-[hsl(var(--fg-muted))]">
                        <span>
                          {task.debtor ? `👤 ${task.debtor.fullName}` : ''}
                        </span>
                        <span>
                          🗓 Срок: {formatDate(task.dueDate)}
                        </span>
                        {task.assignedUser && (
                          <span>👨‍💼 {task.assignedUser.fullName}</span>
                        )}
                        <span className="text-[hsl(var(--fg-subtle))]">
                          Создана: {formatDateTime(task.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    {task.status === 'pending' || task.status === 'in_progress' ? (
                      <div className="flex gap-2 shrink-0">
                        <Button
                          variant="success"
                          size="xs"
                          onClick={() => completeTask.mutate(task.id, {
                            onSuccess: () => toast.success('Задача выполнена'),
                          })}
                          id={`complete-task-${task.id}`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Выполнить</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => cancelTask.mutate(task.id)}
                          className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--danger))]"
                          title="Отменить"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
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
                      {Object.entries(TYPE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Приоритет</Label>
                  <Select defaultValue="medium" onValueChange={(v) => setValue('priority', v as TaskPriority)}>
                    <SelectTrigger id="task-priority"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(PRIORITY_CONFIG).map(([value, cfg]) => (
                        <SelectItem key={value} value={value}>{cfg.label}</SelectItem>
                      ))}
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
