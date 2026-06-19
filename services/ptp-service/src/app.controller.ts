import { Controller, Get } from '@nestjs/common';

@Controller('ptp')
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'ptp-service',
      timestamp: new Date().toISOString(),
    };
  }
}
