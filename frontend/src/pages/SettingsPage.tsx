import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User as UserIcon, Bell, Shield, Users as UsersIcon, Eye, EyeOff, Edit, Save, ArrowLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { useChangePassword } from '@/api/auth';
import { useNotificationSettings, useUpdateNotificationSettings } from '@/api/notifications';
import { useUsers, useUpdateUser, useDeactivateUser } from '@/api/users';
import { usePipelineStages, useCreatePipelineStage, useUpdatePipelineStage } from '@/api/pipeline';
import { getInitials } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { SkeletonTable } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from '@/components/ui/dialog';
import type { User, PipelineStage } from '@/types';

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Введите текущий пароль'),
  newPassword: z.string().min(8, 'Минимум 8 символов'),
  confirmPassword: z.string().min(1, 'Подтвердите пароль'),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Пароли не совпадают',
  path: ['confirmPassword'],
});

type PasswordForm = z.infer<typeof passwordSchema>;

const ROLE_LABELS: Record<string, { label: string; variant: 'danger' | 'warning' | 'info' | 'secondary' }> = {
  admin: { label: 'Администратор', variant: 'danger' },
  supervisor: { label: 'Руководитель', variant: 'warning' },
  collector: { label: 'Взыскатель', variant: 'info' },
  viewer: { label: 'Наблюдатель', variant: 'secondary' },
};

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const changePassword = useChangePassword();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [adminSubView, setAdminSubView] = useState<'menu' | 'users' | 'pipeline'>('menu');

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const updateUser = useUpdateUser();

  // Notification settings hooks
  const { data: notifSettings, isLoading: notifLoading } = useNotificationSettings();
  const updateNotifSettings = useUpdateNotificationSettings();

  // Users management hooks
  const { data: usersList, isLoading: usersLoading } = useUsers();
  const deactivateUser = useDeactivateUser();

  // Pipeline stages hooks
  const { data: stagesList, isLoading: stagesLoading } = usePipelineStages();
  const createStage = useCreatePipelineStage();
  const updateStage = useUpdatePipelineStage();

  // Stage editing modal
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onPasswordSubmit = (data: PasswordForm) => {
    changePassword.mutate(
      { currentPassword: data.currentPassword, newPassword: data.newPassword },
      {
        onSuccess: () => {
          toast.success('Пароль изменён успешно');
          reset();
        },
        onError: () => toast.error('Неверный текущий пароль'),
      },
    );
  };

  const handleProfileSave = () => {
    if (!user) return;
    updateUser.mutate(
      {
        id: user.id,
        dto: { firstName, lastName },
      },
      {
        onSuccess: (updated) => {
          toast.success('Профиль успешно обновлен');
          setIsEditingProfile(false);
          setUser({
            ...user,
            firstName: updated.firstName,
            lastName: updated.lastName,
            fullName: `${updated.lastName ?? ''} ${updated.firstName ?? ''}`.trim(),
          });
        },
        onError: () => toast.error('Не удалось обновить профиль'),
      }
    );
  };

  const handleNotifToggle = (key: 'emailEnabled' | 'taskReminders' | 'ptpReminders', val: boolean) => {
    updateNotifSettings.mutate(
      { [key]: val },
      {
        onSuccess: () => {
          toast.success('Настройки сохранены');
        },
        onError: () => toast.error('Ошибка сохранения настроек'),
      }
    );
  };

  const handleToggleDeactivate = (targetUser: User) => {
    if (targetUser.id === user?.id) {
      toast.error('Вы не можете деактивировать самого себя');
      return;
    }

    if (targetUser.isActive) {
      deactivateUser.mutate(targetUser.id, {
        onSuccess: () => toast.success('Пользователь деактивирован'),
        onError: () => toast.error('Не удалось деактивировать пользователя'),
      });
    } else {
      updateUser.mutate(
        { id: targetUser.id, dto: { isActive: true } },
        {
          onSuccess: () => toast.success('Пользователь активирован'),
          onError: () => toast.error('Не удалось активировать пользователя'),
        }
      );
    }
  };

  const handleStageSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = fd.get('name') as string;
    const color = fd.get('color') as string;
    const order = Number(fd.get('order'));
    const description = fd.get('description') as string;

    if (!name) {
      toast.error('Введите название этапа');
      return;
    }

    if (editingStage) {
      updateStage.mutate(
        {
          id: editingStage.id,
          dto: { name, color, order, description },
        },
        {
          onSuccess: () => {
            toast.success('Этап обновлен успешно');
            setStageModalOpen(false);
            setEditingStage(null);
          },
          onError: () => toast.error('Не удалось обновить этап'),
        }
      );
    } else {
      createStage.mutate(
        { name, color, order, description },
        {
          onSuccess: () => {
            toast.success('Этап успешно создан');
            setStageModalOpen(false);
          },
          onError: () => toast.error('Не удалось создать этап'),
        }
      );
    }
  };

  const roleConfig = user ? (ROLE_LABELS[user.role] ?? { label: user.role, variant: 'info' as const }) : null;

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Настройки</h1>
        <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">Управление профилем и настройками</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile" id="settings-profile-tab">
            <UserIcon className="h-4 w-4" /> Профиль
          </TabsTrigger>
          <TabsTrigger value="notifications" id="settings-notif-tab">
            <Bell className="h-4 w-4" /> Уведомления
          </TabsTrigger>
          {user?.role === 'admin' && (
            <TabsTrigger value="admin" id="settings-admin-tab">
              <Shield className="h-4 w-4" /> Администрирование
            </TabsTrigger>
          )}
        </TabsList>

        {/* Profile tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Мой профиль</CardTitle>
                  <CardDescription>Ваши учётные данные</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (isEditingProfile) {
                      handleProfileSave();
                    } else {
                      setIsEditingProfile(true);
                    }
                  }}
                  loading={updateUser.isPending}
                >
                  {isEditingProfile ? (
                    <><Save className="h-3.5 w-3.5 mr-1" /> Сохранить</>
                  ) : (
                    <><Edit className="h-3.5 w-3.5 mr-1" /> Изменить</>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-xl">
                    {user ? getInitials(user.fullName) : 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-lg font-bold text-[hsl(var(--fg))]">{user?.fullName}</p>
                  <p className="text-sm text-[hsl(var(--fg-muted))]">{user?.email}</p>
                  {roleConfig && (
                    <Badge variant={roleConfig.variant} className="mt-1.5">{roleConfig.label}</Badge>
                  )}
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {isEditingProfile ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lastName">Фамилия</Label>
                      <Input
                        id="edit-lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-firstName">Имя</Label>
                      <Input
                        id="edit-firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">ФИО</p>
                      <p className="text-sm text-[hsl(var(--fg))] mt-1">{user?.fullName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">Email</p>
                      <p className="text-sm text-[hsl(var(--fg))] mt-1">{user?.email}</p>
                    </div>
                  </>
                )}
                <div>
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">Роль в системе</p>
                  <p className="text-sm text-[hsl(var(--fg))] mt-1 capitalize">{user?.role}</p>
                </div>
                <div>
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">Статус</p>
                  <Badge variant={user?.isActive ? 'success' : 'danger'} className="mt-1">
                    {user?.isActive ? 'Активен' : 'Неактивен'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Change password */}
          <Card>
            <CardHeader>
              <CardTitle>Смена пароля</CardTitle>
              <CardDescription>Используйте сложный пароль (минимум 8 символов)</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Текущий пароль</Label>
                  <Input
                    id="current-password"
                    type={showCurrent ? 'text' : 'password'}
                    placeholder="••••••••"
                    error={errors.currentPassword?.message}
                    rightIcon={
                      <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--fg))]">
                        {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                    {...register('currentPassword')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Новый пароль</Label>
                  <Input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    placeholder="••••••••"
                    error={errors.newPassword?.message}
                    rightIcon={
                      <button type="button" onClick={() => setShowNew(!showNew)} className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--fg))]">
                        {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                    {...register('newPassword')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Подтвердите новый пароль</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="••••••••"
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword')}
                  />
                </div>
                <Button type="submit" loading={changePassword.isPending} id="save-password-btn">
                  Изменить пароль
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications tab */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Уведомления</CardTitle>
              <CardDescription>Настройки оповещений в реальном времени</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {notifLoading ? (
                <div className="space-y-3">
                  <SkeletonTable rows={3} cols={1} />
                </div>
              ) : notifSettings ? (
                <>
                  <div className="flex items-center justify-between py-3 border-b border-[hsl(var(--border))]">
                    <div className="min-w-0 flex-1 pr-4">
                      <p className="text-sm font-medium text-[hsl(var(--fg))]">Email-уведомления</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5">Дублировать важные уведомления на ваш почтовый ящик</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="emailEnabled"
                        type="checkbox"
                        className="sr-only peer"
                        checked={notifSettings.emailEnabled}
                        onChange={(e) => handleNotifToggle('emailEnabled', e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-[hsl(var(--bg-tertiary))] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-[hsl(var(--primary))] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all border border-[hsl(var(--border))]" />
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[hsl(var(--border))]">
                    <div className="min-w-0 flex-1 pr-4">
                      <p className="text-sm font-medium text-[hsl(var(--fg))]">Напоминания о задачах</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5">Оповещения о наступающих сроках задач и новых назначениях</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="taskReminders"
                        type="checkbox"
                        className="sr-only peer"
                        checked={notifSettings.taskReminders}
                        onChange={(e) => handleNotifToggle('taskReminders', e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-[hsl(var(--bg-tertiary))] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-[hsl(var(--primary))] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all border border-[hsl(var(--border))]" />
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div className="min-w-0 flex-1 pr-4">
                      <p className="text-sm font-medium text-[hsl(var(--fg))]">Напоминания о PTP</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5">Уведомления об ожидаемых платежах и нарушениях PTP</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="ptpReminders"
                        type="checkbox"
                        className="sr-only peer"
                        checked={notifSettings.ptpReminders}
                        onChange={(e) => handleNotifToggle('ptpReminders', e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-[hsl(var(--bg-tertiary))] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-[hsl(var(--primary))] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all border border-[hsl(var(--border))]" />
                    </label>
                  </div>
                </>
              ) : (
                <div className="text-center py-6 text-sm text-[hsl(var(--fg-muted))]">
                  Не удалось загрузить настройки уведомлений
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Admin tab */}
        {user?.role === 'admin' && (
          <TabsContent value="admin">
            {adminSubView === 'menu' && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Администрирование</CardTitle>
                    <Badge variant="danger">Admin</Badge>
                  </div>
                  <CardDescription>Управление пользователями и этапами Pipeline</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="border-dashed">
                      <CardContent className="p-5 text-center">
                        <UsersIcon className="h-8 w-8 text-[hsl(var(--primary))] mx-auto mb-2" />
                        <p className="text-sm font-semibold text-[hsl(var(--fg))]">Пользователи</p>
                        <p className="text-xs text-[hsl(var(--fg-muted))] mt-1">Активация, деактивация и управление ролями</p>
                        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setAdminSubView('users')}>
                          Открыть
                        </Button>
                      </CardContent>
                    </Card>
                    <Card className="border-dashed">
                      <CardContent className="p-5 text-center">
                        <Shield className="h-8 w-8 text-[hsl(var(--warning))] mx-auto mb-2" />
                        <p className="text-sm font-semibold text-[hsl(var(--fg))]">Этапы Pipeline</p>
                        <p className="text-xs text-[hsl(var(--fg-muted))] mt-1">Создание и настройка этапов воронки взыскания</p>
                        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setAdminSubView('pipeline')}>
                          Открыть
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Users sub-view */}
            {adminSubView === 'users' && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setAdminSubView('menu')} className="p-1 h-auto mr-1">
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <CardTitle>Пользователи</CardTitle>
                    </div>
                  </div>
                  <CardDescription>Управление статусом активности учетных записей</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {usersLoading ? (
                    <div className="p-6"><SkeletonTable rows={5} cols={4} /></div>
                  ) : usersList ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Пользователь</TableHead>
                          <TableHead>Роль</TableHead>
                          <TableHead>Статус</TableHead>
                          <TableHead className="text-right">Действия</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {usersList.map((u) => {
                          const conf = ROLE_LABELS[u.role] ?? { label: u.role, variant: 'secondary' as const };
                          return (
                            <TableRow key={u.id}>
                              <TableCell className="font-semibold text-sm">{u.fullName} <span className="text-xs text-[hsl(var(--fg-muted))] font-normal">({u.email})</span></TableCell>
                              <TableCell><Badge variant={conf.variant}>{conf.label}</Badge></TableCell>
                              <TableCell>
                                <Badge variant={u.isActive ? 'success' : 'danger'}>
                                  {u.isActive ? 'Активен' : 'Отключен'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={u.id === user?.id}
                                  onClick={() => handleToggleDeactivate(u)}
                                >
                                  {u.isActive ? 'Деактивировать' : 'Активировать'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-sm text-[hsl(var(--fg-muted))]">Не удалось загрузить пользователей</div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Pipeline stages sub-view */}
            {adminSubView === 'pipeline' && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setAdminSubView('menu')} className="p-1 h-auto mr-1">
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <CardTitle>Этапы Pipeline</CardTitle>
                    </div>
                    <Button size="sm" className="gap-1" onClick={() => { setEditingStage(null); setStageModalOpen(true); }}>
                      <Plus className="h-3.5 w-3.5" /> Создать
                    </Button>
                  </div>
                  <CardDescription>Управление этапами Kanban-доски воронки взыскания</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {stagesLoading ? (
                    <div className="p-6"><SkeletonTable rows={5} cols={4} /></div>
                  ) : stagesList ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Название</TableHead>
                          <TableHead>Цвет</TableHead>
                          <TableHead>Порядок</TableHead>
                          <TableHead>Описание</TableHead>
                          <TableHead className="text-right">Действия</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...stagesList].sort((a, b) => a.order - b.order).map((s) => (
                          <TableRow key={s.id}>
                            <TableCell className="font-semibold text-sm">{s.name}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <div className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: s.color }} />
                                <span className="font-mono text-xs">{s.color}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm font-mono">{s.order}</TableCell>
                            <TableCell className="text-sm max-w-48 truncate text-[hsl(var(--fg-muted))]">{s.description || '—'}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingStage(s);
                                  setStageModalOpen(true);
                                }}
                              >
                                Изменить
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-sm text-[hsl(var(--fg-muted))]">Не удалось загрузить этапы</div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}
      </Tabs>

      {/* Stage Dialog */}
      <Dialog open={stageModalOpen} onOpenChange={setStageModalOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{editingStage ? 'Редактировать этап' : 'Создать этап Pipeline'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleStageSubmit}>
            <DialogBody className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="stage-name">Название этапа *</Label>
                <Input
                  id="stage-name"
                  name="name"
                  required
                  defaultValue={editingStage?.name || ''}
                  placeholder="Например, Первичный контакт"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="stage-color">Цвет (HEX/CSS) *</Label>
                  <Input
                    id="stage-color"
                    name="color"
                    required
                    defaultValue={editingStage?.color || '#3b82f6'}
                    placeholder="#3b82f6"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stage-order">Порядок сортировки *</Label>
                  <Input
                    id="stage-order"
                    name="order"
                    type="number"
                    required
                    defaultValue={editingStage?.order !== undefined ? editingStage.order : 10}
                    placeholder="10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="stage-description">Описание этапа</Label>
                <Input
                  id="stage-description"
                  name="description"
                  defaultValue={editingStage?.description || ''}
                  placeholder="Назначение и критерии этапа..."
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStageModalOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" loading={createStage.isPending || updateStage.isPending}>
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
