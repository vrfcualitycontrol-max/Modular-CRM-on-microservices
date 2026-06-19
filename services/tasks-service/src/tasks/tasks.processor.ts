import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { TasksService } from './tasks.service';
import { Injectable } from '@nestjs/common';

@Processor('tasks-cron')
@Injectable()
export class TasksProcessor extends WorkerHost {
  constructor(private readonly tasksService: TasksService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    console.log(`Processing tasks-cron job: ${job.name} (ID: ${job.id})`);
    if (job.name === 'check-overdue') {
      const result = await this.tasksService.checkOverdueTasks();
      return result;
    }
    return {};
  }
}
