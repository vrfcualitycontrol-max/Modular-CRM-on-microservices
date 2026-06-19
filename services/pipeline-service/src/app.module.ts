import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { PipelineModule } from './pipeline/pipeline.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, PipelineModule],
  controllers: [AppController],
})
export class AppModule {}
