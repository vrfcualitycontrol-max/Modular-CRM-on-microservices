import { Controller, Get, Post, Query, UseGuards, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Analytics & Reports')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get(['dashboard', 'kpi/dashboard'])
  @ApiOperation({ summary: 'Сводные KPI дашборда' })
  async getDashboard() {
    return this.analyticsService.getDashboard();
  }

  @Get(['collection-rate', 'collection-chart'])
  @ApiOperation({ summary: 'Динамика сборов (Collection Rate)' })
  @ApiQuery({ name: 'period', required: false, enum: ['daily', 'monthly'] })
  async getCollectionRate(@Query('period') period?: string) {
    return this.analyticsService.getCollectionRate(period);
  }

  @Get('ptp-fulfillment')
  @ApiOperation({ summary: 'Показатель выполнения обещаний платежей (PTP Fulfillment Rate)' })
  async getPtpFulfillment() {
    return this.analyticsService.getPtpFulfillment();
  }

  @Get('collector-activity')
  @ApiOperation({ summary: 'Показатели активности коллекторов' })
  @Roles('ADMIN', 'MANAGER')
  async getCollectorActivity() {
    return this.analyticsService.getCollectorActivity();
  }

  @Get(['pipeline-conversion', 'stage-distribution'])
  @ApiOperation({ summary: 'Конверсия/распределение по этапам воронки' })
  async getPipelineConversion() {
    return this.analyticsService.getPipelineConversion();
  }

  @Get('interaction-stats')
  @ApiOperation({ summary: 'Статистика взаимодействий по типам' })
  async getInteractionStats(@Query() filters?: any) {
    return this.analyticsService.getInteractionStats(filters);
  }

  @Get('overdue-aging')
  @ApiOperation({ summary: 'Бакеты старения задолженности (Aging)' })
  async getOverdueAging() {
    return this.analyticsService.getOverdueAging();
  }

  @Get('export/debtors')
  @ApiOperation({ summary: 'Экспорт списка должников в Excel' })
  @Roles('ADMIN', 'MANAGER')
  async exportDebtors(@Res() res: Response) {
    return this.analyticsService.exportDebtorsToExcel(res);
  }

  @Post('export')
  @ApiOperation({ summary: 'Экспорт аналитического отчета в Excel (XLSX) - POST' })
  @Roles('ADMIN', 'MANAGER')
  async exportReportPost(@Res() res: Response) {
    return this.analyticsService.exportToExcel(res);
  }

  @Get('export/report')
  @ApiOperation({ summary: 'Экспорт аналитического отчета в Excel (XLSX) - GET' })
  @Roles('ADMIN', 'MANAGER')
  async exportReportGet(@Res() res: Response) {
    return this.analyticsService.exportToExcel(res);
  }
}
