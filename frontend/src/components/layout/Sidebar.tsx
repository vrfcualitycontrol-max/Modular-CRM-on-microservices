import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Kanban,
  CheckSquare,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  roles?: string[];
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Дашборд' },
  { to: '/debtors', icon: Users, label: 'Должники' },
  { to: '/contracts', icon: FileText, label: 'Договоры' },
  { to: '/pipeline', icon: Kanban, label: 'Pipeline' },
  { to: '/tasks', icon: CheckSquare, label: 'Задачи' },
  { to: '/analytics', icon: BarChart3, label: 'Аналитика', roles: ['admin', 'supervisor'] },
  { to: '/settings', icon: Settings, label: 'Настройки' },
];

export function Sidebar() {
  const { isSidebarCollapsed, toggleSidebarCollapsed, setSidebarOpen } = useUiStore();
  const { user } = useAuthStore();
  const location = useLocation();

  const filtered = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-[hsl(var(--sidebar-bg))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-300 shrink-0',
        isSidebarCollapsed ? 'w-16' : 'w-60',
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center h-16 px-4 border-b border-[hsl(var(--sidebar-border))]',
        isSidebarCollapsed ? 'justify-center' : 'gap-3',
      )}>
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0">
          <Shield className="h-4 w-4 text-white" />
        </div>
        {!isSidebarCollapsed && (
          <div className="min-w-0">
            <div className="text-[hsl(var(--sidebar-fg))] font-bold text-sm leading-tight truncate">
              Soft Collection
            </div>
            <div className="text-[hsl(var(--fg-subtle))] text-[10px] tracking-wider uppercase font-mono">
              CRM v2.0
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {filtered.map((item) => {
          const isActive = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              title={isSidebarCollapsed ? item.label : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-[hsl(var(--sidebar-item-active))] text-white shadow-sm'
                  : 'text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-item-hover))] hover:text-white',
                isSidebarCollapsed && 'justify-center px-2',
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" size={18} />
              {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
              {isActive && !isSidebarCollapsed && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse-dot" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-3 border-t border-[hsl(var(--sidebar-border))]">
        <button
          onClick={toggleSidebarCollapsed}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[hsl(var(--fg-subtle))] hover:text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-item-hover))] transition-all text-xs font-medium"
          title={isSidebarCollapsed ? 'Развернуть меню' : 'Свернуть меню'}
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Свернуть</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
