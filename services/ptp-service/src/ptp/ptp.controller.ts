import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { PtpService } from './ptp.service';
import { CreatePtpDto } from './dto/create-ptp.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('PTP & Payments')
@Controller()
export class PtpController {
  constructor(private readonly ptpService: PtpService) {}

  // ─── PTP ENDPOINTS ──────────────────────────────────────────────────────────
  @Get('ptp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить список всех PTP' })
  async findAllPtps() {
    return this.ptpService.findAllPtps();
  }

  @Get('ptp/upcoming')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить список PTP на ближайшие 7 дней' })
  async findUpcomingPtps() {
    return this.ptpService.findUpcomingPtps();
  }

  @Get('ptp/debtor/:debtorId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить историю PTP должника' })
  async findPtpsByDebtor(@Param('debtorId') debtorId: string) {
    return this.ptpService.findPtpsByDebtor(debtorId);
  }

  @Post('ptp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать обещание платежа (PTP)' })
  async createPtp(@Body() createPtpDto: CreatePtpDto, @GetUser('id') userId: string) {
    return this.ptpService.createPtp(createPtpDto, userId);
  }

  @Get('ptp/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Просмотр параметров PTP' })
  async findOnePtp(@Param('id') id: string) {
    return this.ptpService.findOnePtp(id);
  }

  @Patch('ptp/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить параметры PTP' })
  async updatePtp(@Param('id') id: string, @Body() updatePtpDto: Partial<CreatePtpDto>) {
    return this.ptpService.updatePtp(id, updatePtpDto);
  }

  @Patch('ptp/:id/fulfill')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Отметить PTP выполненным вручную' })
  async fulfillPtp(@Param('id') id: string) {
    return this.ptpService.fulfillPtp(id);
  }

  @Patch('ptp/:id/broken')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Отметить PTP нарушенным вручную' })
  async breakPtp(@Param('id') id: string) {
    return this.ptpService.breakPtp(id);
  }

  // ─── PAYMENTS ENDPOINTS ──────────────────────────────────────────────────────
  @Get('payments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить журнал платежей' })
  async findAllPayments() {
    return this.ptpService.findAllPayments();
  }

  @Post('payments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Зарегистрировать платеж' })
  async createPayment(@Body() createPaymentDto: CreatePaymentDto) {
    return this.ptpService.createPayment(createPaymentDto);
  }

  @Post('payments/import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Импорт банковской выписки платежей (XLSX/CSV)' })
  async importPayments(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл выписки не передан');
    }
    return this.ptpService.importPayments(file.buffer);
  }
}
