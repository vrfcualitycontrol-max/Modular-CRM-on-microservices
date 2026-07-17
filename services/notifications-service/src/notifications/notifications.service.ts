import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';
import { EmailService } from './email.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
    private readonly emailService: EmailService,
  ) {}

  // ─── NOTIFICATIONS CRUD ──────────────────────────────────────────────────────
  async findAll(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return notifications.map(n => ({
      ...n,
      body: n.message,
    }));
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException('Уведомление не найдено');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });
    return { count };
  }

  // ─── NOTIFICATION SETTINGS ───────────────────────────────────────────────────
  async getSettings(userId: string) {
    let settings = await this.prisma.notificationSettings.findUnique({
      where: { userId },
    });

    if (!settings) {
      settings = await this.prisma.notificationSettings.create({
        data: {
          userId,
          emailEnabled: true,
          taskReminders: true,
          ptpReminders: true,
        },
      });
    }

    return settings;
  }

  async updateSettings(userId: string, dto: UpdateSettingsDto) {
    const settings = await this.getSettings(userId);
    return this.prisma.notificationSettings.update({
      where: { id: settings.id },
      data: dto,
    });
  }

  // ─── HELPERS ─────────────────────────────────────────────────────────────────
  /**
   * Получает email пользователя из схемы auth (cross-schema запрос).
   * Возвращает null если пользователь не найден или email не задан.
   */
  private async getUserEmail(userId: string): Promise<string | null> {
    try {
      const users = await this.prisma.$queryRaw<Array<{ email: string }>>`
        SELECT email FROM auth.users WHERE id = ${userId} AND is_active = true LIMIT 1
      `;
      return users[0]?.email || null;
    } catch (e) {
      console.warn(`Failed to fetch user email for userId=${userId}: ${e.message}`);
      return null;
    }
  }

  // ─── CORE NOTIFICATION ACTION ───────────────────────────────────────────────
  /**
   * Создаёт уведомление: сохраняет в БД, отправляет через WebSocket и (опционально) Email.
   */
  async createNotification(
    userId: string,
    data: { title: string; message: string; type: string; link?: string },
  ) {
    // 1. Загружаем настройки пользователя
    const settings = await this.getSettings(userId);

    if (data.type === 'task_reminder' && !settings.taskReminders) {
      console.log(`Skipping notification: task_reminder is disabled for user ${userId}`);
      return null;
    }
    if (data.type === 'ptp_reminder' && !settings.ptpReminders) {
      console.log(`Skipping notification: ptp_reminder is disabled for user ${userId}`);
      return null;
    }

    // 2. Сохраняем в БД
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        title: data.title,
        message: data.message,
        type: data.type,
        link: data.link || null,
      },
    });

    // 3. Реал-тайм через WebSocket
    this.gateway.sendToUser(userId, 'notification.new', {
      ...notification,
      body: notification.message,
    });

    // 4. Email-уведомление (если включено в настройках пользователя)
    if (settings.emailEnabled) {
      // Получаем email асинхронно, не блокируя ответ
      this.getUserEmail(userId).then((email) => {
        if (email) {
          this.emailService
            .sendNotification(email, data.title, data.message)
            .catch((err) =>
              console.error(`Email send failed for user ${userId}: ${err.message}`),
            );
        } else {
          console.warn(`Cannot send email: user ${userId} has no email address in auth.users`);
        }
      });
    }

    return {
      ...notification,
      body: notification.message,
    };
  }

  // ─── NATS EVENTS HANDLERS ────────────────────────────────────────────────────
  async handleTaskOverdue(data: {
    taskId: string;
    title: string;
    dueDate: string;
    assignedToId: string;
  }) {
    console.log(`Received task.overdue in Notifications Service for task ${data.taskId}`);
    if (!data.assignedToId) {
      console.warn('Skipping overdue task notification: assignedToId is empty');
      return;
    }

    const dateStr = data.dueDate ? new Date(data.dueDate).toLocaleDateString('ru-RU') : '';
    await this.createNotification(data.assignedToId, {
      title: 'Просрочена задача',
      message: `Задача "${data.title}" просрочена (срок: ${dateStr})`,
      type: 'task_reminder',
      link: `/tasks/${data.taskId}`,
    });
  }

  async handlePtpBroken(data: {
    ptpId: string;
    debtorId: string;
    contractId: string;
    promisedAmount: number;
    promisedDate: string;
  }) {
    console.log(`Received ptp.broken in Notifications Service for PTP ${data.ptpId}`);
    try {
      // 1. Ищем назначенного коллектора по контракту
      const contracts = await this.prisma.$queryRaw<any[]>`
        SELECT assigned_to_id as "assignedToId" FROM debtors.contracts WHERE id = ${data.contractId}
      `;
      let targetUserId = contracts[0]?.assignedToId;

      // 2. Если коллектора нет — ищем создателя PTP
      if (!targetUserId) {
        const ptps = await this.prisma.$queryRaw<any[]>`
          SELECT created_by_id as "createdById" FROM ptp.ptp_records WHERE id = ${data.ptpId}
        `;
        targetUserId = ptps[0]?.createdById;
      }

      if (!targetUserId) {
        console.warn(`Skipping broken PTP notification: no collector or PTP creator found for contract ${data.contractId}`);
        return;
      }

      await this.createNotification(targetUserId, {
        title: 'Нарушено обещание платежа (PTP)',
        message: `Должник нарушил обещание оплаты на сумму ${data.promisedAmount} руб.`,
        type: 'ptp_reminder',
        link: `/contracts/${data.contractId}`,
      });
    } catch (e) {
      console.error(`Error processing ptp.broken notification: ${e.message}`);
    }
  }

  async handlePipelineMoved(data: {
    contractId: string;
    debtorId: string;
    toStageName: string;
    movedById: string;
  }) {
    console.log(`Received pipeline.moved in Notifications Service for contract ${data.contractId}`);
    try {
      const contracts = await this.prisma.$queryRaw<any[]>`
        SELECT assigned_to_id as "assignedToId" FROM debtors.contracts WHERE id = ${data.contractId}
      `;
      const targetUserId = contracts[0]?.assignedToId;

      if (!targetUserId) {
        console.log(`Skipping pipeline move notification: no collector assigned to contract ${data.contractId}`);
        return;
      }

      // Не отправляем уведомление самому себе
      if (targetUserId === data.movedById) {
        console.log(`Skipping pipeline move notification: moved by the assigned collector themselves (${targetUserId})`);
        return;
      }

      await this.createNotification(targetUserId, {
        title: 'Контракт перемещен по воронке',
        message: `Договор перемещен на этап "${data.toStageName}"`,
        type: 'new_assignment',
        link: `/contracts/${data.contractId}`,
      });
    } catch (e) {
      console.error(`Error processing pipeline.moved notification: ${e.message}`);
    }
  }
}
