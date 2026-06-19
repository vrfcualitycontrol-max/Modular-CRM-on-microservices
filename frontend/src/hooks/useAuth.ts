import { useAuthStore } from '@/store/authStore';

export function useAuth() {
  const { user, isAuthenticated, accessToken, logout } = useAuthStore();

  return {
    user,
    isAuthenticated,
    accessToken,
    logout,
    isAdmin: user?.role === 'admin',
    isSupervisor: user?.role === 'admin' || user?.role === 'supervisor',
    isCollector: user?.role === 'collector',
    hasRole: (roles: string[]) => !!user && roles.includes(user.role),
  };
}
