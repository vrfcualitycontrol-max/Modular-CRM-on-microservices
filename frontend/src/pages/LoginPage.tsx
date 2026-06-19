import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useLogin } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState } from 'react';

const schema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(1, 'Введите пароль'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, setAuth } = useAuthStore();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (data: FormValues) => {
    login.mutate(data, {
      onSuccess: (result) => {
        const rawRole = (result.user.role as string || '').toUpperCase();
        let mappedRole: 'admin' | 'supervisor' | 'collector' = 'collector';
        if (rawRole === 'ADMIN') {
          mappedRole = 'admin';
        } else if (rawRole === 'MANAGER') {
          mappedRole = 'supervisor';
        } else if (rawRole === 'COLLECTOR') {
          mappedRole = 'collector';
        }

        const user = {
          ...result.user,
          fullName: result.user.fullName
            ?? `${(result.user as unknown as { firstName?: string }).firstName ?? ''} ${(result.user as unknown as { lastName?: string }).lastName ?? ''}`.trim(),
          role: mappedRole,
        };
        setAuth(user, result.accessToken, result.refreshToken ?? '');
        toast.success(`Добро пожаловать, ${user.fullName}!`);
        navigate('/dashboard', { replace: true });
      },
      onError: () => {
        setError('root', { message: 'Неверный email или пароль' });
      },
    });
  };

  return (
    <div className="min-h-screen flex bg-[hsl(var(--bg))]">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex flex-col flex-1 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-12 relative overflow-hidden">
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'linear-gradient(hsl(217 91% 60% / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(217 91% 60% / 0.3) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Glow circles */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl" />

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-lg leading-tight">Soft Collection</div>
              <div className="text-blue-400 text-xs font-mono">CRM v2.0</div>
            </div>
          </div>

          <div className="mt-auto space-y-6">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Управление
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                взысканием долгов
              </span>
            </h1>
            <p className="text-slate-400 text-base leading-relaxed max-w-md">
              Профессиональная система для мягкого взыскания задолженностей: должники, Pipeline, задачи, аналитика и уведомления в реальном времени.
            </p>

            <div className="flex flex-wrap gap-3">
              {['Kanban Pipeline', 'Аналитика KPI', 'PTP контроль', 'WebSocket уведомления'].map((tag) => (
                <span key={tag} className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-medium">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 lg:max-w-md flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-[hsl(var(--fg))] font-bold text-lg">Soft Collection CRM</div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[hsl(var(--fg))]">Вход в систему</h2>
            <p className="text-sm text-[hsl(var(--fg-muted))]">Введите ваши учётные данные</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Root error */}
            {errors.root && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[hsl(var(--danger-bg))] border border-[hsl(var(--danger)/0.2)] text-[hsl(var(--danger-fg))] text-sm animate-slide-up">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errors.root.message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@crm.ru"
                autoComplete="email"
                autoFocus
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="current-password"
                error={errors.password?.message}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--fg))] transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('password')}
              />
            </div>

            <Button
              id="login-btn"
              type="submit"
              className="w-full h-11"
              loading={login.isPending}
            >
              {login.isPending ? 'Вход…' : 'Войти'}
            </Button>
          </form>

          <p className="text-center text-xs text-[hsl(var(--fg-subtle))]">
            © 2026 Soft Collection CRM. Все права защищены.
          </p>
        </div>
      </div>
    </div>
  );
}
