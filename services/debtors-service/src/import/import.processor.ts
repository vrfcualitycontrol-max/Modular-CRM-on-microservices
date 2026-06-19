import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { DebtorsService } from '../debtors/debtors.service';
import { Injectable } from '@nestjs/common';

@Processor('import-debtors')
@Injectable()
export class ImportProcessor extends WorkerHost {
  constructor(
    private prisma: PrismaService,
    private debtorsService: DebtorsService,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    const { rows, userId } = job.data;
    console.log(
      `BullMQ Processing job ${job.id} with ${rows.length} rows, triggered by user ${userId}`,
    );

    let importedCount = 0;
    let errorCount = 0;

    // Обрабатываем строки пачками по 100 штук во избежание переполнения пула транзакций
    const chunkSize = 100;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const createdContracts: any[] = [];

      await this.prisma.$transaction(async (tx) => {
        for (const row of chunk) {
          try {
            // Маппинг полей (поддержка как русских, так и английских колонок)
            const lastName = String(row.lastName || row['Фамилия'] || '').trim();
            const firstName = String(row.firstName || row['Имя'] || '').trim();
            const middleName = String(row.middleName || row['Отчество'] || '').trim() || null;
            const phone = String(row.phone || row['Телефон'] || '').trim() || null;
            const email = String(row.email || row['Email'] || '').trim() || null;
            const passportSeries =
              String(row.passportSeries || row['Серия паспорта'] || '').trim() || null;
            const passportNumber =
              String(row.passportNumber || row['Номер паспорта'] || '').trim() || null;

            const birthDateRaw = row.birthDate || row['Дата рождения'];
            const birthDate = birthDateRaw ? new Date(birthDateRaw) : null;

            const registrationAddress =
              String(row.registrationAddress || row['Адрес регистрации'] || '').trim() || null;
            const actualAddress =
              String(row.actualAddress || row['Фактический адрес'] || '').trim() || null;

            const contractNumber = String(row.contractNumber || row['Номер договора'] || '').trim();
            const totalAmount = parseFloat(row.totalAmount || row['Сумма долга'] || '0');
            const currency = String(row.currency || row['Валюта'] || 'RUB').trim();

            if (!firstName || !lastName || !contractNumber) {
              console.warn(`Skipping invalid row: missing name or contract number`, row);
              errorCount++;
              continue;
            }

            // Проверка: существует ли уже контракт с таким номером?
            const existingContract = await tx.contract.findUnique({
              where: { contractNumber },
            });
            if (existingContract) {
              console.warn(`Contract ${contractNumber} already exists. Skipping.`);
              errorCount++;
              continue;
            }

            // Ищем должника по паспорту или телефону
            let debtorId: string | null = null;
            if (passportSeries && passportNumber) {
              const d = await tx.debtor.findFirst({
                where: { passportSeries, passportNumber, deletedAt: null },
              });
              if (d) debtorId = d.id;
            }

            if (!debtorId && phone) {
              const d = await tx.debtor.findFirst({
                where: { phone, deletedAt: null },
              });
              if (d) debtorId = d.id;
            }

            // Если должника нет, создаем
            if (!debtorId) {
              const debtor = await tx.debtor.create({
                data: {
                  firstName,
                  lastName,
                  middleName,
                  phone,
                  email,
                  passportSeries,
                  passportNumber,
                  birthDate,
                  registrationAddress,
                  actualAddress,
                  createdById: userId,
                },
              });
              debtorId = debtor.id;
            }

            // Создаем контракт
            const created = await tx.contract.create({
              data: {
                contractNumber,
                debtorId,
                totalAmount,
                remainingAmount: totalAmount,
                currency,
                status: 'NEW',
              },
            });

            createdContracts.push(created);
            importedCount++;
          } catch (e) {
            console.error('Error processing row inside transaction chunk:', e);
            errorCount++;
          }
        }
      });

      // Отправляем NATS-события для всех успешно сохраненных контрактов
      for (const contract of createdContracts) {
        try {
          this.debtorsService.emitContractCreated(contract);
        } catch (e) {
          console.error(
            `Error emitting NATS contract.created event for ${contract.contractNumber}:`,
            e,
          );
        }
      }

      // Обновляем прогресс джобы
      const progress = Math.min(100, Math.round(((i + chunk.length) / rows.length) * 100));
      await job.updateProgress(progress);
    }

    console.log(
      `Job ${job.id} completed. Imported: ${importedCount}, Errors/Skipped: ${errorCount}`,
    );
    return { importedCount, errorCount };
  }
}
