import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Menu, Moon, Sun, LogOut, User, Search, Check } from 'lucide-react';
import { cn, getInitials, formatRelativeTime } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { useNotificationsStore } from '@/store/notificationsStore';
import { useMarkAllRead } from '@/api/notifications';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

export function TopBar() {
  const { isDarkMode, toggleDarkMode, toggleSidebar } = useUiStore();
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount, markAllRead: markAllReadLocal } = useNotificationsStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const markAllRead = useMarkAllRead();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => markAllReadLocal(),
    });
  };

  const recentNotifs = notifications.slice(0, 5);

  return (
    <header className="h-16 shrink-0 flex items-center justify-between px-4 sm:px-6 border-b border-[hsl(var(--border))] bg-[hsl(var(--card-bg))] z-40">
      {/* Left: mobile menu + page context */}
      <div className="flex items-center gap-3">
        <button
          id="mobile-menu-btn"
          onClick={toggleSidebar}
          className="md:hidden p-2 rounded-lg text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))] hover:bg-[hsl(var(--bg-secondary))] transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        {/* Search shortcut */}
        <Link
          to="/debtors"
          className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] text-sm text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))] hover:border-[hsl(var(--border-strong))] transition-all min-w-[180px]"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">Поиск должников…</span>
        </Link>

        {/* Dark mode toggle */}
        <Button
          id="dark-mode-toggle"
          variant="ghost"
          size="icon"
          onClick={toggleDarkMode}
          title={isDarkMode ? 'Светлая тема' : 'Тёмная тема'}
        >
          {isDarkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </Button>

        {/* Notifications */}
        <DropdownMenu open={notifOpen} onOpenChange={setNotifOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              id="notifications-btn"
              variant="ghost"
              size="icon"
              className="relative"
              title="Уведомления"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className={cn(
                  'absolute top-1.5 right-1.5 flex items-center justify-center rounded-full bg-[hsl(var(--danger))] text-white font-bold leading-none',
                  unreadCount > 9 ? 'h-4 w-4 text-[9px]' : 'h-4 w-4 text-[10px]',
                )}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-3 py-2.5">
              <DropdownMenuLabel className="p-0 text-sm font-semibold">
                Уведомления
              </DropdownMenuLabel>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs text-[hsl(var(--primary))] hover:underline flex items-center gap-1"
                >
                  <Check className="h-3 w-3" />
                  Все прочитаны
                </button>
              )}
            </div>
            <DropdownMenuSeparator />
            {recentNotifs.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-[hsl(var(--fg-muted))]">
                Нет уведомлений
              </div>
            ) : (
              recentNotifs.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'px-3 py-2.5 border-b border-[hsl(var(--border))] last:border-0 cursor-pointer hover:bg-[hsl(var(--bg-secondary))] transition-colors',
                    !n.isRead && 'bg-[hsl(var(--primary)/0.04)]',
                  )}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && (
                      <div className="mt-1.5 h-2 w-2 rounded-full bg-[hsl(var(--primary))] shrink-0" />
                    )}
                    <div className={cn(!n.isRead && 'pl-0', n.isRead && 'pl-4')}>
                      <p className="text-sm font-medium text-[hsl(var(--fg))] leading-snug">
                        {n.title}
                      </p>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5 line-clamp-2">
                        {n.body}
                      </p>
                      <p className="text-[10px] text-[hsl(var(--fg-subtle))] mt-1">
                        {formatRelativeTime(n.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              id="user-menu-btn"
              className="flex items-center gap-2 pl-2 rounded-lg hover:bg-[hsl(var(--bg-secondary))] transition-colors pr-1 py-1"
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-xs">
                  {user ? getInitials(user.fullName) : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left min-w-0 max-w-[120px]">
                <p className="text-xs font-semibold text-[hsl(var(--fg))] truncate leading-tight">
                  {user?.fullName ?? 'Пользователь'}
                </p>
                <p className="text-[10px] text-[hsl(var(--fg-muted))] capitalize">{user?.role}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>
              <div className="text-sm font-semibold truncate">{user?.fullName}</div>
              <div className="text-xs text-[hsl(var(--fg-muted))] truncate">{user?.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <User className="h-4 w-4" />
              Профиль
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
