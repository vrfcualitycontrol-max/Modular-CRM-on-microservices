import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ImportController } from './import.controller';
import { ImportProcessor } from './import.processor';
import { DebtorsModule } from '../debtors/debtors.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    DebtorsModule,
    BullModule.registerQueue({
      name: 'import-debtors',
    }),
  ],
  controllers: [ImportController],
  providers: [ImportProcessor],
})
export class ImportModule {}
