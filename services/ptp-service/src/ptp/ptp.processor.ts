import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PtpService } from './ptp.service';
import { Injectable } from '@nestjs/common';

@Processor('ptp-cron')
@Injectable()
export class PtpProcessor extends WorkerHost {
  constructor(private readonly ptpService: PtpService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    console.log(`Processing ptp-cron job: ${job.name} (ID: ${job.id})`);
    if (job.name === 'check-broken-ptp') {
      const result = await this.ptpService.checkBrokenPtps();
      return result;
    }
    return {};
  }
}
