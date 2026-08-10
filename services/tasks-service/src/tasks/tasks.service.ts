import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ClientProxy } from '@nestjs/microservices';
import { TaskStatus, TaskPriority, TaskType } from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  // ─── TASKS CRUD ─────────────────────────────────────────────────────────────
  async createTask(createTaskDto: CreateTaskDto, userId?: string) {
    const type = (createTaskDto.type || 'CALL').toUpperCase() as TaskType;
    const createdById = userId || createTaskDto.createdById || 'system';
    const status = (createTaskDto.status || 'PENDING').toUpperCase() as TaskStatus;
    const priority = (createTaskDto.priority || 'MEDIUM').toUpperCase() as TaskPriority;

    const { type: _, createdById: __, status: ___, priority: ____, ...rest } = createTaskDto;

    return this.prisma.task.create({
      data: {
        ...rest,
        type,
        status,
        priority,
        createdById,
        dueDate: createTaskDto.dueDate ? new Date(createTaskDto.dueDate) : null,
      },
    });
  }

  async findAllTasks(query: {
    assignedToId?: string;
    status?: string;
    priority?: string;
    dueDateStart?: string;
    dueDateEnd?: string;
  }) {
    const where: any = {};

    if (query.assignedToId) {
      where.assignedToId = query.assignedToId;
    }
    if (query.status) {
      // Нормализуем статус к UPPERCASE для сравнения с enum в БД
      where.status = query.status.toUpperCase();
    }
    if (query.priority) {
      where.priority = query.priority.toUpperCase();
    }
    if (query.dueDateStart || query.dueDateEnd) {
      where.dueDate = {};
      if (query.dueDateStart) {
        where.dueDate.gte = new Date(query.dueDateStart + 'T00:00:00Z');
      }
      if (query.dueDateEnd) {
        // Включаем весь последний день (до конца дня)
        where.dueDate.lte = new Date(query.dueDateEnd + 'T23:59:59Z');
      }
    }

    const tasks = await this.prisma.task.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    });

    // Обогащаем данными должника (cross-schema SQL)
    const debtorIds = [...new Set(tasks.map(t => t.debtorId).filter(Boolean))];
    let debtors: any[] = [];
    if (debtorIds.length > 0) {
      try {
        debtors = await this.prisma.$queryRaw<any[]>`
          SELECT id, first_name as "firstName", last_name as "lastName", middle_name as "middleName"
          FROM debtors.debtors
          WHERE id = ANY(${debtorIds}::text[])
        `;
      } catch (e) {
        // Не критично — данные о должнике опциональны
      }
    }
    const debtorMap = new Map(debtors.map(d => [d.id, d]));

    const enriched = tasks.map(task => {
      const d = debtorMap.get(task.debtorId);
      return {
        ...task,
        debtor: d
          ? { id: d.id, fullName: [d.lastName, d.firstName, d.middleName].filter(Boolean).join(' ') }
          : task.debtorId
          ? { id: task.debtorId, fullName: 'Должник' }
          : null,
      };
    });

    return enriched;
  }


  async findOneTask(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: { comments: true },
    });
    if (!task) {
      throw new NotFoundException('Задача не найдена');
    }
    return task;
  }

  async updateTask(id: string, updateTaskDto: UpdateTaskDto) {
    await this.findOneTask(id);
    const { type, status, priority, ...rest } = updateTaskDto;
    return this.prisma.task.update({
      where: { id },
      data: {
        ...rest,
        type: type ? (type.toUpperCase() as TaskType) : undefined,
        status: status ? (status.toUpperCase() as TaskStatus) : undefined,
        priority: priority ? (priority.toUpperCase() as TaskPriority) : undefined,
        dueDate: updateTaskDto.dueDate ? new Date(updateTaskDto.dueDate) : undefined,
      },
    });
  }

  async deleteTask(id: string) {
    await this.findOneTask(id);
    return this.prisma.task.delete({
      where: { id },
    });
  }

  async completeTask(id: string) {
    await this.findOneTask(id);
    return this.prisma.task.update({
      where: { id },
      data: {
        status: 'COMPLETED' as TaskStatus,
        completedAt: new Date(),
      },
    });
  }

  async findMyTasks(userId: string) {
    return this.prisma.task.findMany({
      where: { assignedToId: userId },
      orderBy: { dueDate: 'asc' },
    });
  }

  async bulkCreateTasks(dto: { tasks: CreateTaskDto[] }, userId?: string) {
    const data = dto.tasks.map((taskDto) => {
      const type = (taskDto.type || 'CALL').toUpperCase() as TaskType;
      const createdById = userId || taskDto.createdById || 'system';
      const status = (taskDto.status || 'PENDING').toUpperCase() as TaskStatus;
      const priority = (taskDto.priority || 'MEDIUM').toUpperCase() as TaskPriority;
      const { type: _, createdById: __, status: ___, priority: ____, ...rest } = taskDto;
      return {
        ...rest,
        type,
        status,
        priority,
        createdById,
        dueDate: taskDto.dueDate ? new Date(taskDto.dueDate) : null,
      };
    });

    await this.prisma.task.createMany({
      data,
    });

    return { success: true, count: data.length };
  }

  async getCalendar(query: { assignedToId?: string }) {
    // Агрегация по дням на уровне сервиса (для совместимости со всеми СУБД)
    const where: any = { dueDate: { not: null } };
    if (query.assignedToId) {
      where.assignedToId = query.assignedToId;
    }

    const tasks = await this.prisma.task.findMany({
      where,
      select: { dueDate: true },
    });

    const counts: { [date: string]: number } = {};
    for (const t of tasks) {
      if (t.dueDate) {
        const dateStr = t.dueDate.toISOString().split('T')[0];
        counts[dateStr] = (counts[dateStr] || 0) + 1;
      }
    }

    return Object.keys(counts).map((date) => ({
      date,
      count: counts[date],
    }));
  }

  // ─── COMMENTS ───────────────────────────────────────────────────────────────
  async addComment(taskId: string, createCommentDto: CreateCommentDto, userId: string) {
    await this.findOneTask(taskId);
    return this.prisma.taskComment.create({
      data: {
        ...createCommentDto,
        taskId,
        userId,
      },
    });
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  async handlePipelineMoved(data: {
    contractId: string;
    debtorId: string;
    toStageName: string;
    movedById: string;
  }) {
    console.log(`Received pipeline.moved event in Tasks Service for contract ${data.contractId}`);
    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 1); // +1 день

      await this.prisma.task.create({
        data: {
          title: `Связаться с должником на новом этапе "${data.toStageName}"`,
          description: `Контракт ${data.contractId} перемещен на этап "${data.toStageName}"`,
          status: 'PENDING',
          priority: 'MEDIUM',
          dueDate,
          debtorId: data.debtorId || null,
          contractId: data.contractId,
        },
      });
      console.log('Task created for pipeline stage change');
    } catch (e) {
      console.error(`Error saving pipeline.moved task: ${e.message}`);
    }
  }

  async handlePtpBroken(data: {
    ptpId: string;
    debtorId: string;
    contractId: string;
    promisedAmount: number;
  }) {
    console.log(`Received ptp.broken event in Tasks Service for contract ${data.contractId}`);
    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 1); // +1 день

      await this.prisma.task.create({
        data: {
          title: 'Перезвонить по нарушенному PTP',
          description: `Нарушено обещание платежа (PTP ID: ${data.ptpId}) на сумму ${data.promisedAmount} руб.`,
          status: 'PENDING',
          priority: 'HIGH',
          dueDate,
          debtorId: data.debtorId,
          contractId: data.contractId,
        },
      });
      console.log('Task created for broken PTP');
    } catch (e) {
      console.error(`Error saving ptp.broken task: ${e.message}`);
    }
  }

  // ─── OVERDUE CHECK CRON ──────────────────────────────────────────────────────
  async checkOverdueTasks() {
    console.log('Running checkOverdueTasks check...');
    try {
      const overdueTasks = await this.prisma.task.findMany({
        where: {
          status: { in: ['PENDING', 'IN_PROGRESS'] as TaskStatus[] },
          dueDate: { lt: new Date() },
        },
      });

      console.log(`Found ${overdueTasks.length} overdue tasks to process`);
      const processed = [];

      for (const task of overdueTasks) {
        const updated = await this.prisma.task.update({
          where: { id: task.id },
          data: { status: 'OVERDUE' },
        });

        // Отправка NATS события task.overdue
        this.natsClient.emit('task.overdue', {
          taskId: updated.id,
          title: updated.title,
          dueDate: updated.dueDate ? updated.dueDate.toISOString() : null,
          assignedToId: updated.assignedToId || null,
        });

        processed.push(updated);
      }

      return { count: processed.length, tasks: processed };
    } catch (e) {
      console.error(`Error checking overdue tasks: ${e.message}`);
      throw e;
    }
  }
}
