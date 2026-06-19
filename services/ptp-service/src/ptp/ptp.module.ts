import { Module, OnModuleInit } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PtpService } from './ptp.service';
import { PtpController } from './ptp.controller';
import { PtpProcessor } from './ptp.processor';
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
      name: 'ptp-cron',
    }),
  ],
  providers: [PtpService, PtpProcessor],
  controllers: [PtpController],
  exports: [PtpService],
})
export class PtpModule implements OnModuleInit {
  constructor(@InjectQueue('ptp-cron') private readonly cronQueue: Queue) {}

  async onModuleInit() {
    console.log('Registering repeatable job for checking broken PTP records...');
    try {
      // Очищаем старые repeatable джобы, чтобы избежать дублирования
      const repeatableJobs = await this.cronQueue.getRepeatableJobs();
      for (const job of repeatableJobs) {
        await this.cronQueue.removeRepeatableByKey(job.key);
      }

      // Добавляем repeatable джобу: ежедневно в 00:05 (5 0 * * *)
      await this.cronQueue.add(
        'check-broken-ptp',
        {},
        {
          repeat: {
            pattern: '5 0 * * *',
          },
        },
      );
      console.log('Repeatable job check-broken-ptp successfully registered');
    } catch (e) {
      console.error('Failed to register repeatable job check-broken-ptp:', e.message);
    }
  }
}
