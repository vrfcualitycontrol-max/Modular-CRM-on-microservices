import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';
import { TaskStatus, TaskPriority, TaskType } from '@prisma/client';

describe('TasksService', () => {
  let service: TasksService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  const mockTask = {
    id: 'task-1',
    title: 'Test Task',
    description: 'Description',
    type: TaskType.CALL,
    status: TaskStatus.PENDING,
    priority: TaskPriority.MEDIUM,
    dueDate: new Date(),
    assignedToId: 'agent-1',
    debtorId: 'debtor-1',
    contractId: 'contract-1',
    completedAt: null,
    createdById: 'agent-2',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrisma = {
    task: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      createMany: jest.fn(),
    },
  };

  const mockNats = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: 'NATS_SERVICE', useValue: mockNats },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    prisma = module.get(PrismaService);
    natsClient = module.get('NATS_SERVICE');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTask', () => {
    it('should create a task', async () => {
      prisma.task.create.mockResolvedValue(mockTask);

      const result = await service.createTask({
        title: 'Test Task',
        type: 'CALL',
        priority: 'MEDIUM',
        status: 'PENDING',
      }, 'agent-2');

      expect(prisma.task.create).toHaveBeenCalled();
      expect(result.id).toBe(mockTask.id);
    });
  });

  describe('findOneTask', () => {
    it('should return a task', async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);

      const result = await service.findOneTask('task-1');

      expect(prisma.task.findUnique).toHaveBeenCalledWith({
        where: { id: 'task-1' },
        include: { comments: true },
      });
      expect(result.id).toBe(mockTask.id);
    });

    it('should throw NotFoundException if task not found', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.findOneTask('invalid-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateTask', () => {
    it('should update a task', async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);
      prisma.task.update.mockResolvedValue({
        ...mockTask,
        title: 'Updated Task',
      });

      const result = await service.updateTask('task-1', { title: 'Updated Task' });

      expect(prisma.task.update).toHaveBeenCalled();
      expect(result.title).toBe('Updated Task');
    });
  });

  describe('completeTask', () => {
    it('should mark task as completed', async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);
      prisma.task.update.mockResolvedValue({
        ...mockTask,
        status: TaskStatus.COMPLETED,
      });

      const result = await service.completeTask('task-1');

      expect(prisma.task.update).toHaveBeenCalledWith({
        where: { id: 'task-1' },
        data: {
          status: TaskStatus.COMPLETED,
          completedAt: expect.any(Date),
        },
      });
      expect(result.status).toBe(TaskStatus.COMPLETED);
    });
  });

  describe('checkOverdueTasks', () => {
    it('should process overdue tasks and emit events', async () => {
      prisma.task.findMany.mockResolvedValue([mockTask]);
      prisma.task.update.mockResolvedValue({
        ...mockTask,
        status: TaskStatus.OVERDUE,
      });

      const result = await service.checkOverdueTasks();

      expect(prisma.task.findMany).toHaveBeenCalled();
      expect(prisma.task.update).toHaveBeenCalledWith({
        where: { id: 'task-1' },
        data: { status: TaskStatus.OVERDUE },
      });
      expect(natsClient.emit).toHaveBeenCalledWith('task.overdue', expect.any(Object));
      expect(result.tasks[0].status).toBe(TaskStatus.OVERDUE);
    });
  });
});
