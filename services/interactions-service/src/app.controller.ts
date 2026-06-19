import { Controller, Get } from '@nestjs/common';

@Controller('interactions')
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'interactions-service',
      timestamp: new Date().toISOString(),
    };
  }
}
