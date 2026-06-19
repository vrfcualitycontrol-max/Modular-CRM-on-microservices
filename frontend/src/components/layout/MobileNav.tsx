import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Kanban,
  CheckSquare,
  BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const mobileNav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Дашборд' },
  { to: '/debtors', icon: Users, label: 'Должники' },
  { to: '/pipeline', icon: Kanban, label: 'Pipeline' },
  { to: '/tasks', icon: CheckSquare, label: 'Задачи' },
  { to: '/analytics', icon: BarChart3, label: 'Аналитика', roles: ['admin', 'supervisor'] },
];

export function MobileNav() {
  const { user } = useAuthStore();

  const filtered = mobileNav.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[hsl(var(--card-bg))] border-t border-[hsl(var(--border))] flex items-stretch safe-area-pb">
      {filtered.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 text-[10px] font-medium transition-colors min-h-[56px] touch-manipulation',
                isActive
                  ? 'text-[hsl(var(--primary))]'
                  : 'text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))]',
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className={cn(
                  'p-1.5 rounded-lg transition-all',
                  isActive && 'bg-[hsl(var(--primary)/0.1)]',
                )}>
                  <Icon size={20} />
                </div>
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
