import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: any;
  let gateway: any;

  const mockNotification = {
    id: 'notif-1',
    userId: 'user-1',
    title: 'New Task',
    message: 'You have a new task assigned.',
    type: 'task_reminder',
    isRead: false,
    link: '/tasks',
    createdAt: new Date(),
  };

  const mockSettings = {
    id: 'settings-1',
    userId: 'user-1',
    emailEnabled: true,
    taskReminders: true,
    ptpReminders: true,
  };

  let mockPrisma: any;
  let mockGateway: any;

  beforeEach(async () => {
    mockPrisma = {
      notification: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        create: jest.fn(),
      },
      notificationSettings: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    mockGateway = {
      sendToUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsGateway, useValue: mockGateway },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    prisma = module.get(PrismaService);
    gateway = module.get(NotificationsGateway);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all notifications with body property', async () => {
      prisma.notification.findMany.mockResolvedValue([mockNotification]);

      const result = await service.findAll('user-1');

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'desc' },
      });
      expect(result[0].body).toBe(mockNotification.message);
    });
  });

  describe('markAsRead', () => {
    it('should mark a notification as read', async () => {
      prisma.notification.findFirst.mockResolvedValue(mockNotification);
      prisma.notification.update.mockResolvedValue({
        ...mockNotification,
        isRead: true,
      });

      const result = await service.markAsRead('notif-1', 'user-1');

      expect(prisma.notification.findFirst).toHaveBeenCalled();
      expect(prisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'notif-1' },
        data: { isRead: true },
      });
      expect(result.isRead).toBe(true);
    });

    it('should throw NotFoundException if notification not found', async () => {
      prisma.notification.findFirst.mockResolvedValue(null);

      await expect(service.markAsRead('invalid-id', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSettings', () => {
    it('should return settings if found', async () => {
      prisma.notificationSettings.findUnique.mockResolvedValue(mockSettings);

      const result = await service.getSettings('user-1');

      expect(prisma.notificationSettings.findUnique).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
      expect(result.id).toBe(mockSettings.id);
    });

    it('should create and return default settings if not found', async () => {
      prisma.notificationSettings.findUnique.mockResolvedValue(null);
      prisma.notificationSettings.create.mockResolvedValue(mockSettings);

      const result = await service.getSettings('user-1');

      expect(prisma.notificationSettings.create).toHaveBeenCalled();
      expect(result.id).toBe(mockSettings.id);
    });
  });

  describe('createNotification', () => {
    it('should create notification and send via gateway if setting is enabled', async () => {
      prisma.notificationSettings.findUnique.mockResolvedValue(mockSettings);
      prisma.notification.create.mockResolvedValue(mockNotification);

      const result = await service.createNotification('user-1', {
        title: 'New Task',
        message: 'You have a new task assigned.',
        type: 'task_reminder',
      });

      expect(prisma.notification.create).toHaveBeenCalled();
      expect(gateway.sendToUser).toHaveBeenCalledWith('user-1', 'notification.new', expect.any(Object));
      expect(result.id).toBe(mockNotification.id);
    });

    it('should not create notification if settings disabled for type', async () => {
      prisma.notificationSettings.findUnique.mockResolvedValue({
        ...mockSettings,
        taskReminders: false,
      });

      const result = await service.createNotification('user-1', {
        title: 'New Task',
        message: 'You have a new task assigned.',
        type: 'task_reminder',
      });

      expect(prisma.notification.create).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });
  });
});
