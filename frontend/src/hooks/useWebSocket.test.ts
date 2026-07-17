// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// ─── Mock socket.io-client ─────────────────────────────────────────────────────
const eventHandlers: Record<string, (...args: any[]) => void> = {};
const mockSocket = {
  on: vi.fn((event: string, handler: (...args: any[]) => void) => {
    eventHandlers[event] = handler;
  }),
  disconnect: vi.fn(),
  connected: false,
  id: 'mock-socket-id',
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

// ─── Mock sonner ────────────────────────────────────────────────────────────────
const mockToast = vi.fn();
vi.mock('sonner', () => ({
  toast: (...args: any[]) => mockToast(...args),
}));

// ─── Mock auth store ───────────────────────────────────────────────────────────
const mockAuthState = {
  isAuthenticated: true,
  accessToken: 'mock-jwt-token',
};

vi.mock('@/store/authStore', () => ({
  useAuthStore: vi.fn(() => mockAuthState),
}));

// ─── Mock notifications store ──────────────────────────────────────────────────
const mockAddNotification = vi.fn();
vi.mock('@/store/notificationsStore', () => ({
  useNotificationsStore: vi.fn(() => ({
    addNotification: mockAddNotification,
  })),
}));

// ─── Static import ─────────────────────────────────────────────────────────────
import { useWebSocket } from './useWebSocket';
import { io } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';

// ─── Tests ────────────────────────────────────────────────────────────────────
describe('useWebSocket', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset socket state
    mockSocket.connected = false;
    // Reset event handlers
    Object.keys(eventHandlers).forEach(k => delete eventHandlers[k]);
    // Reset auth to default
    (useAuthStore as any).mockReturnValue(mockAuthState);
  });

  it('initializes socket connection when authenticated', () => {
    renderHook(() => useWebSocket());
    expect(io).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        path: '/ws/socket.io',
        auth: { token: 'mock-jwt-token' },
        transports: ['websocket', 'polling'],
        reconnection: true,
      }),
    );
  });

  it('registers connect, disconnect, notification.new event listeners', () => {
    renderHook(() => useWebSocket());
    const events = mockSocket.on.mock.calls.map(([e]) => e);
    expect(events).toContain('connect');
    expect(events).toContain('disconnect');
    expect(events).toContain('notification.new');
  });

  it('does not connect when user is not authenticated', () => {
    (useAuthStore as any).mockReturnValue({ isAuthenticated: false, accessToken: null });
    renderHook(() => useWebSocket());
    expect(io).not.toHaveBeenCalled();
  });

  it('does not connect when accessToken is null', () => {
    (useAuthStore as any).mockReturnValue({ isAuthenticated: true, accessToken: null });
    renderHook(() => useWebSocket());
    expect(io).not.toHaveBeenCalled();
  });

  it('calls addNotification when notification.new event fires', () => {
    renderHook(() => useWebSocket());

    const mockNotification = {
      id: 'n1',
      title: 'Тест',
      body: 'Тестовое уведомление',
      type: 'task_reminder',
      isRead: false,
      createdAt: '2026-07-17T00:00:00Z',
    };

    act(() => {
      eventHandlers['notification.new']?.(mockNotification);
    });

    expect(mockAddNotification).toHaveBeenCalledWith(mockNotification);
  });

  it('shows toast when notification.new event fires', () => {
    renderHook(() => useWebSocket());

    const mockNotification = {
      id: 'n2',
      title: 'Важное уведомление',
      body: 'Текст уведомления',
      type: 'task_reminder',
      isRead: false,
      createdAt: '2026-07-17T00:00:00Z',
    };

    act(() => {
      eventHandlers['notification.new']?.(mockNotification);
    });

    expect(mockToast).toHaveBeenCalledWith(
      'Важное уведомление',
      expect.objectContaining({ description: 'Текст уведомления', duration: 5000 }),
    );
  });

  it('disconnects socket when user logs out', () => {
    mockSocket.connected = true;
    (useAuthStore as any).mockReturnValue({ isAuthenticated: true, accessToken: 'token' });

    const { rerender } = renderHook(() => useWebSocket());

    // Simulate logout
    (useAuthStore as any).mockReturnValue({ isAuthenticated: false, accessToken: null });
    rerender();

    expect(mockSocket.disconnect).toHaveBeenCalled();
  });

  it('returns null when not authenticated', () => {
    (useAuthStore as any).mockReturnValue({ isAuthenticated: false, accessToken: null });
    const { result } = renderHook(() => useWebSocket());
    expect(result.current).toBeNull();
  });

  it('uses "/" as fallback URL if VITE_WS_URL is not set', () => {
    renderHook(() => useWebSocket());
    const callUrl = (io as any).mock.calls[0]?.[0];
    expect(typeof callUrl).toBe('string');
    expect(callUrl.length).toBeGreaterThan(0);
  });

  it('registers reconnection options', () => {
    renderHook(() => useWebSocket());
    const options = (io as any).mock.calls[0]?.[1];
    expect(options.reconnectionDelay).toBe(2000);
    expect(options.reconnectionAttempts).toBe(5);
  });
});
