import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { EventPattern, Payload } from '@nestjs/microservices';
import { DebtorsService } from './debtors.service';
import { CreateDebtorDto } from './dto/create-debtor.dto';
import { UpdateDebtorDto } from './dto/update-debtor.dto';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { UpdateContractStatusDto } from './dto/update-contract-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Debtors & Contracts')
@Controller()
export class DebtorsController {
  constructor(private debtorsService: DebtorsService) {}

  // ─── HTTP DEBTORS ───────────────────────────────────────────────────────────
  @Get('debtors')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получение списка должников с пагинацией и поиском' })
  @ApiQuery({ name: 'search', required: false, description: 'Поиск по ФИО или телефону' })
  @ApiQuery({ name: 'createdById', required: false, description: 'Фильтр по создателю' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  async findAllDebtors(
    @Query('search') search?: string,
    @Query('createdById') createdById?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.debtorsService.findAllDebtors({ search, createdById, page, pageSize });
  }

  @Get('debtors/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Детальная информация о должнике' })
  async findOneDebtor(@Param('id') id: string) {
    return this.debtorsService.findOneDebtor(id);
  }

  @Post('debtors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'COLLECTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создание нового должника' })
  async createDebtor(@Body() createDebtorDto: CreateDebtorDto, @GetUser('id') userId: string) {
    return this.debtorsService.createDebtor(createDebtorDto, userId);
  }

  @Patch('debtors/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'COLLECTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновление данных должника' })
  async updateDebtor(
    @Param('id') id: string,
    @Body() updateDebtorDto: UpdateDebtorDto,
    @GetUser('id') userId: string,
  ) {
    return this.debtorsService.updateDebtor(id, updateDebtorDto, userId);
  }

  @Delete('debtors/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Мягкое удаление должника' })
  async softDeleteDebtor(@Param('id') id: string) {
    return this.debtorsService.softDeleteDebtor(id);
  }

  @Get('debtors/:id/contracts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получение договоров конкретного должника' })
  async findContractsByDebtor(@Param('id') id: string) {
    return this.debtorsService.findContractsByDebtor(id);
  }

  @Get('debtors/:id/history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'История изменений данных должника' })
  async findHistoryByDebtor(@Param('id') id: string) {
    return this.debtorsService.findHistoryByDebtor(id);
  }

  // ─── HTTP CONTRACTS ─────────────────────────────────────────────────────────
  @Get('debtors/contracts/all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получение списка всех договоров с пагинацией и поиском' })
  async findAllContracts(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.debtorsService.findAllContracts({ search, status, page, limit });
  }

  @Get('contracts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получение списка всех договоров (все)' })
  async findAllContractsLegacy() {
    return this.debtorsService.findAllContracts();
  }

  @Get('contracts/search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Поиск договора по номеру' })
  @ApiQuery({ name: 'number', required: true })
  async searchContractByNumber(@Query('number') number: string) {
    return this.debtorsService.searchContractByNumber(number);
  }

  @Get('contracts/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Детальная информация о договоре' })
  async findOneContract(@Param('id') id: string) {
    return this.debtorsService.findOneContract(id);
  }

  @Post('contracts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создание нового договора долга' })
  async createContract(@Body() createContractDto: CreateContractDto) {
    return this.debtorsService.createContract(createContractDto);
  }

  @Patch('contracts/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновление данных договора (остаток, назначение)' })
  async updateContract(
    @Param('id') id: string,
    @Body() updateContractDto: UpdateContractDto,
    @GetUser('id') userId: string,
  ) {
    return this.debtorsService.updateContract(id, updateContractDto, userId);
  }

  @Patch('contracts/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Изменение статуса договора' })
  async updateContractStatus(
    @Param('id') id: string,
    @Body() updateContractStatusDto: UpdateContractStatusDto,
    @GetUser('id') userId: string,
  ) {
    return this.debtorsService.updateContractStatus(id, updateContractStatusDto.status, userId);
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  @EventPattern('payment.received')
  async handlePaymentReceived(
    @Payload() data: { contractId: string; amount: number; paymentId: string },
  ) {
    await this.debtorsService.handlePaymentReceived(data);
  }
}
