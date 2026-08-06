import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EventPattern, Payload } from '@nestjs/microservices';
import { InteractionsService } from './interactions.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { CreateScriptDto } from './dto/create-script.dto';
import { UpdateScriptDto } from './dto/update-script.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Interactions & Scripts')
@Controller()
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

  // ─── INTERACTIONS ───────────────────────────────────────────────────────────
  @Get('interactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить весь лог взаимодействий' })
  async findAllInteractions() {
    return this.interactionsService.findAllInteractions();
  }

  @Post('interactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать запись о контакте' })
  async createInteraction(@Body() createInteractionDto: CreateInteractionDto, @GetUser('id') userId: string) {
    return this.interactionsService.createInteraction(createInteractionDto, userId);
  }

  @Get('interactions/debtor/:debtorId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить историю контактов по должнику' })
  async findInteractionsByDebtor(@Param('debtorId') debtorId: string) {
    return this.interactionsService.findInteractionsByDebtor(debtorId);
  }

  @Get('interactions/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Детальный просмотр контакта' })
  async findOneInteraction(@Param('id') id: string) {
    return this.interactionsService.findOneInteraction(id);
  }

  @Delete('interactions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить запись о контакте' })
  async deleteInteraction(@Param('id') id: string) {
    return this.interactionsService.deleteInteraction(id);
  }

  // ─── SCRIPTS ────────────────────────────────────────────────────────────────
  @Get('scripts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить список скриптов разговора' })
  async findAllScripts() {
    return this.interactionsService.findAllScripts();
  }

  @Post('scripts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать скрипт разговора' })
  async createScript(@Body() createScriptDto: CreateScriptDto) {
    return this.interactionsService.createScript(createScriptDto);
  }

  @Patch('scripts/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить скрипт разговора' })
  async updateScript(@Param('id') id: string, @Body() updateScriptDto: UpdateScriptDto) {
    return this.interactionsService.updateScript(id, updateScriptDto);
  }

  @Delete('scripts/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить скрипт разговора' })
  async deleteScript(@Param('id') id: string) {
    return this.interactionsService.deleteScript(id);
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  @EventPattern('pipeline.moved')
  async handlePipelineMoved(
    @Payload() data: {
      contractId: string;
      debtorId: string;
      fromStageName: string | null;
      toStageName: string;
      movedById: string;
      movedAt: string;
    },
  ) {
    await this.interactionsService.handlePipelineMoved(data);
  }
}
