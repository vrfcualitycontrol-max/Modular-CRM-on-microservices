import { Controller, Get } from '@nestjs/common';

@Controller('debtors')
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'debtors-service',
      timestamp: new Date().toISOString(),
    };
  }
}
