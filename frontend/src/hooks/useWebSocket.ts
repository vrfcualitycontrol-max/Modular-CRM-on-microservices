import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { useNotificationsStore } from '@/store/notificationsStore';
import type { Notification } from '@/types';

let globalSocket: Socket | null = null;

export function useWebSocket() {
  const { isAuthenticated, accessToken } = useAuthStore();
  const { addNotification } = useNotificationsStore();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      if (globalSocket?.connected) {
        globalSocket.disconnect();
        globalSocket = null;
      }
      return;
    }

    // Reuse existing connection
    if (globalSocket?.connected) {
      socketRef.current = globalSocket;
      return;
    }

    const socket = io('/', {
      path: '/ws/socket.io',
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('[WS] Connected:', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[WS] Disconnected:', reason);
    });

    socket.on('notification', (notification: Notification) => {
      addNotification(notification);
      toast(notification.title, {
        description: notification.body,
        duration: 5000,
      });
    });

    socket.on('task:due', (data: { taskId: string; description: string }) => {
      toast.warning('Задача просрочена', {
        description: data.description,
        duration: 8000,
        action: {
          label: 'Открыть',
          onClick: () => { window.location.href = `/tasks`; },
        },
      });
    });

    socket.on('ptp:broken', (data: { debtorName: string }) => {
      toast.error('PTP нарушен', {
        description: `${data.debtorName} не выполнил обещание оплаты`,
        duration: 8000,
      });
    });

    globalSocket = socket;
    socketRef.current = socket;

    return () => {
      // Do NOT disconnect on component unmount — keep global connection
    };
  }, [isAuthenticated, accessToken, addNotification]);

  return socketRef.current;
}
