import { Controller, Get, Post, Patch, Body, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { EventPattern, Payload } from '@nestjs/microservices';
import { PipelineService } from './pipeline.service';
import { CreateStageDto } from './dto/create-stage.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { MoveContractDto } from './dto/move-contract.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Pipeline / Kanban')
@Controller()
export class PipelineController {
  constructor(private pipelineService: PipelineService) {}

  @Get('stages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получение списка всех этапов пайплайна (воронки)' })
  @ApiResponse({ status: 200, description: 'Список стадий' })
  async getStages() {
    return this.pipelineService.getStages();
  }

  @Post('stages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Добавление новой стадии (только для Admin)' })
  async createStage(@Body() createStageDto: CreateStageDto) {
    return this.pipelineService.createStage(createStageDto);
  }

  @Patch('stages/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Редактирование стадии воронки (только для Admin)' })
  async updateStage(@Param('id') id: string, @Body() updateStageDto: UpdateStageDto) {
    return this.pipelineService.updateStage(id, updateStageDto);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Статистика по стадиям воронки (количество и сумма долга)' })
  async getPipelineStats() {
    return this.pipelineService.getPipelineStats();
  }

  @Get('contracts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Получение контрактов, сгруппированных по стадиям воронки (для Kanban)',
  })
  async getContractsGroupedByStages() {
    return this.pipelineService.getContractsGroupedByStages();
  }

  @Patch('move')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'COLLECTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Перемещение карточки контракта на другой этап' })
  async moveContract(@Body() moveContractDto: MoveContractDto, @GetUser('id') userId: string) {
    return this.pipelineService.moveContract(
      moveContractDto.contractId,
      moveContractDto.targetStageId,
      userId,
    );
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  @EventPattern('contract.created')
  async handleContractCreated(
    @Payload() data: { contractId: string; contractNumber: string; debtorId: string },
  ) {
    await this.pipelineService.handleContractCreated(data);
  }
}
