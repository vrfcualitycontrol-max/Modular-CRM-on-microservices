import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Bell, Shield, Users, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { useChangePassword } from '@/api/auth';
import { getInitials } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Введите текущий пароль'),
  newPassword: z.string().min(8, 'Минимум 8 символов'),
  confirmPassword: z.string().min(1, 'Подтвердите пароль'),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Пароли не совпадают',
  path: ['confirmPassword'],
});

type PasswordForm = z.infer<typeof passwordSchema>;

const ROLE_LABELS: Record<string, { label: string; variant: 'danger' | 'warning' | 'info' }> = {
  admin: { label: 'Администратор', variant: 'danger' },
  supervisor: { label: 'Руководитель', variant: 'warning' },
  collector: { label: 'Взыскатель', variant: 'info' },
};

export default function SettingsPage() {
  const { user } = useAuthStore();
  const changePassword = useChangePassword();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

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
            <User className="h-4 w-4" /> Профиль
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
          {/* Profile card */}
          <Card>
            <CardHeader>
              <CardTitle>Мой профиль</CardTitle>
              <CardDescription>Ваши учётные данные</CardDescription>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">ФИО</p>
                  <p className="text-sm text-[hsl(var(--fg))] mt-1">{user?.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">Email</p>
                  <p className="text-sm text-[hsl(var(--fg))] mt-1">{user?.email}</p>
                </div>
                <div>
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">Роль</p>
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
              <CardDescription>Настройки уведомлений в реальном времени</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { id: 'notif-task-due', label: 'Задачи: напоминание за 1 час', desc: 'Получать уведомление о задачах с наступающим сроком' },
                { id: 'notif-ptp-due', label: 'PTP: напоминание в день платежа', desc: 'Оповещение об ожидаемых платежах должников' },
                { id: 'notif-ptp-broken', label: 'PTP: нарушение обещания', desc: 'Уведомление при нарушении PTP' },
                { id: 'notif-assigned', label: 'Новая задача назначена на меня', desc: 'Оповещение при назначении новых задач' },
              ].map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b border-[hsl(var(--border))] last:border-0">
                  <div className="min-w-0 flex-1 pr-4">
                    <p className="text-sm font-medium text-[hsl(var(--fg))]">{item.label}</p>
                    <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5">{item.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input id={item.id} type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-11 h-6 bg-[hsl(var(--bg-tertiary))] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-[hsl(var(--primary))] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all border border-[hsl(var(--border))]" />
                  </label>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Admin tab */}
        {user?.role === 'admin' && (
          <TabsContent value="admin">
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
                      <Users className="h-8 w-8 text-[hsl(var(--primary))] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[hsl(var(--fg))]">Пользователи</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-1">Создание, редактирование и управление ролями</p>
                      <Button variant="outline" size="sm" className="mt-3 w-full">Открыть</Button>
                    </CardContent>
                  </Card>
                  <Card className="border-dashed">
                    <CardContent className="p-5 text-center">
                      <Shield className="h-8 w-8 text-[hsl(var(--warning))] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[hsl(var(--fg))]">Этапы Pipeline</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-1">Создание и настройка этапов воронки взыскания</p>
                      <Button variant="outline" size="sm" className="mt-3 w-full">Открыть</Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
