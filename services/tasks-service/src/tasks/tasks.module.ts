import { Module, OnModuleInit } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { TasksProcessor } from './tasks.processor';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ClientsModule.registerAsync([
      {
        name: 'NATS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
      },
    ]),
    BullModule.registerQueue({
      name: 'tasks-cron',
    }),
  ],
  providers: [TasksService, TasksProcessor],
  controllers: [TasksController],
  exports: [TasksService],
})
export class TasksModule implements OnModuleInit {
  constructor(@InjectQueue('tasks-cron') private readonly cronQueue: Queue) {}

  async onModuleInit() {
    console.log('Registering repeatable job for checking overdue tasks...');
    try {
      // Очищаем старые repeatable джобы, чтобы избежать дублирования
      const repeatableJobs = await this.cronQueue.getRepeatableJobs();
      for (const job of repeatableJobs) {
        await this.cronQueue.removeRepeatableByKey(job.key);
      }

      // Добавляем repeatable джобу: каждый час (0 * * * *)
      await this.cronQueue.add(
        'check-overdue',
        {},
        {
          repeat: {
            pattern: '0 * * * *',
          },
        },
      );
      console.log('Repeatable job check-overdue successfully registered');
    } catch (e) {
      console.error('Failed to register repeatable job check-overdue:', e.message);
    }
  }
}
