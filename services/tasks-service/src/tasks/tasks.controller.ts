import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { EventPattern, Payload } from '@nestjs/microservices';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Tasks')
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить задачи текущего пользователя' })
  async findMyTasks(@GetUser('id') userId: string) {
    return this.tasksService.findMyTasks(userId);
  }

  @Get('calendar')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить агрегацию задач по дням для календаря' })
  @ApiQuery({ name: 'assignedToId', required: false })
  async getCalendar(@Query('assignedToId') assignedToId?: string) {
    return this.tasksService.getCalendar({ assignedToId });
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить список задач по фильтрам' })
  @ApiQuery({ name: 'assignedToId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'dueDateStart', required: false })
  @ApiQuery({ name: 'dueDateEnd', required: false })
  async findAllTasks(
    @Query('assignedToId') assignedToId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueDateStart') dueDateStart?: string,
    @Query('dueDateEnd') dueDateEnd?: string,
  ) {
    return this.tasksService.findAllTasks({ assignedToId, status, priority, dueDateStart, dueDateEnd });
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать новую задачу' })
  async createTask(@Body() createTaskDto: CreateTaskDto, @GetUser('id') userId: string) {
    return this.tasksService.createTask(createTaskDto, userId);
  }

  @Post('bulk-create')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Массовое создание задач' })
  async bulkCreateTasks(@Body() dto: { tasks: CreateTaskDto[] }, @GetUser('id') userId: string) {
    return this.tasksService.bulkCreateTasks(dto, userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Детальный просмотр задачи' })
  async findOneTask(@Param('id') id: string) {
    return this.tasksService.findOneTask(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить параметры задачи' })
  async updateTask(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto) {
    return this.tasksService.updateTask(id, updateTaskDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить задачу' })
  async deleteTask(@Param('id') id: string) {
    return this.tasksService.deleteTask(id);
  }

  @Patch(':id/complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Завершить задачу' })
  async completeTask(@Param('id') id: string) {
    return this.tasksService.completeTask(id);
  }

  @Post(':id/comments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Добавить комментарий к задаче' })
  async addComment(
    @Param('id') id: string,
    @Body() createCommentDto: CreateCommentDto,
    @GetUser('id') userId: string,
  ) {
    return this.tasksService.addComment(id, createCommentDto, userId);
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  @EventPattern('pipeline.moved')
  async handlePipelineMoved(
    @Payload() data: {
      contractId: string;
      debtorId: string;
      toStageName: string;
      movedById: string;
    },
  ) {
    await this.tasksService.handlePipelineMoved(data);
  }

  @EventPattern('ptp.broken')
  async handlePtpBroken(
    @Payload() data: {
      ptpId: string;
      debtorId: string;
      contractId: string;
      promisedAmount: number;
    },
  ) {
    await this.tasksService.handlePtpBroken(data);
  }
}
