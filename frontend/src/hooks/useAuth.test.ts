// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useAuth } from './useAuth';
import { useAuthStore } from '@/store/authStore';
import { renderHook, act } from '@testing-library/react';

describe('useAuth Hook', () => {
  beforeEach(() => {
    act(() => {
      useAuthStore.getState().logout();
    });
  });

  it('should return default unauthenticated state', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.isSupervisor).toBe(false);
    expect(result.current.isCollector).toBe(false);
  });

  it('should evaluate role flags correctly for admin', () => {
    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: '1',
          email: 'admin@crm.local',
          fullName: 'Admin User',
          role: 'admin',
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        'token',
        'refresh',
      );
    });

    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.isSupervisor).toBe(true);
    expect(result.current.isCollector).toBe(false);
  });

  it('should evaluate role flags correctly for supervisor', () => {
    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: '2',
          email: 'supervisor@crm.local',
          fullName: 'Supervisor User',
          role: 'supervisor',
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        'token',
        'refresh',
      );
    });

    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.isSupervisor).toBe(true);
    expect(result.current.isCollector).toBe(false);
  });

  it('should evaluate role flags correctly for collector', () => {
    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: '3',
          email: 'collector@crm.local',
          fullName: 'Collector User',
          role: 'collector',
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        'token',
        'refresh',
      );
    });

    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.isSupervisor).toBe(false);
    expect(result.current.isCollector).toBe(true);
  });
});
