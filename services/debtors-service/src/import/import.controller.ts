import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as XLSX from 'xlsx';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Import')
@Controller('debtors/import')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'MANAGER')
@ApiBearerAuth()
export class ImportController {
  constructor(@InjectQueue('import-debtors') private readonly importQueue: Queue) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Импорт реестра должников из XLSX/CSV (фоновый процесс)' })
  @ApiResponse({ status: 202, description: 'Импорт успешно запущен в фоновом режиме' })
  @ApiResponse({ status: 400, description: 'Неверный файл или формат' })
  async importDebtors(@UploadedFile() file: Express.Multer.File, @GetUser('id') userId: string) {
    if (!file) {
      throw new BadRequestException('Файл для импорта не передан');
    }

    try {
      // Парсинг буфера файла с помощью SheetJS (xlsx)
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<any>(worksheet);

      if (rows.length === 0) {
        throw new BadRequestException('Файл не содержит записей');
      }

      console.log(`Parsed ${rows.length} rows from uploaded file. Enqueueing BullMQ job...`);

      // Постановка задачи в очередь BullMQ
      const job = await this.importQueue.add('process-rows', {
        rows,
        userId,
      });

      return {
        success: true,
        jobId: job.id,
        message: `Фоновый импорт ${rows.length} строк запущен`,
      };
    } catch (e) {
      console.error('Failed to parse and import file:', e);
      throw new BadRequestException('Ошибка при разборе файла: ' + e.message);
    }
  }
}
