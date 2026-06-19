import { Controller, Get, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Notifications')
@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить список уведомлений текущего пользователя' })
  async findAll(@GetUser('id') userId: string) {
    return this.notificationsService.findAll(userId);
  }

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить количество непрочитанных уведомлений' })
  async getUnreadCount(@GetUser('id') userId: string) {
    return this.notificationsService.getUnreadCount(userId);
  }

  @Patch('read-all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Отметить все уведомления пользователя прочитанными' })
  async markAllAsRead(@GetUser('id') userId: string) {
    return this.notificationsService.markAllAsRead(userId);
  }

  @Get('settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить настройки уведомлений пользователя' })
  async getSettings(@GetUser('id') userId: string) {
    return this.notificationsService.getSettings(userId);
  }

  @Patch('settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить настройки уведомлений пользователя' })
  async updateSettings(
    @GetUser('id') userId: string,
    @Body() updateSettingsDto: UpdateSettingsDto,
  ) {
    return this.notificationsService.updateSettings(userId, updateSettingsDto);
  }

  @Patch(':id/read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Отметить уведомление прочитанным' })
  async markAsRead(@Param('id') id: string, @GetUser('id') userId: string) {
    return this.notificationsService.markAsRead(id, userId);
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  @EventPattern('task.overdue')
  async handleTaskOverdue(
    @Payload() data: {
      taskId: string;
      title: string;
      dueDate: string;
      assignedToId: string;
    },
  ) {
    await this.notificationsService.handleTaskOverdue(data);
  }

  @EventPattern('ptp.broken')
  async handlePtpBroken(
    @Payload() data: {
      ptpId: string;
      debtorId: string;
      contractId: string;
      promisedAmount: number;
      promisedDate: string;
    },
  ) {
    await this.notificationsService.handlePtpBroken(data);
  }

  @EventPattern('pipeline.moved')
  async handlePipelineMoved(
    @Payload() data: {
      contractId: string;
      debtorId: string;
      toStageName: string;
      movedById: string;
    },
  ) {
    await this.notificationsService.handlePipelineMoved(data);
  }
}
