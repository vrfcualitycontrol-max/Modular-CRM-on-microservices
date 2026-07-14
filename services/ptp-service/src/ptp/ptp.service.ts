import { Injectable, NotFoundException, Inject, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePtpDto } from './dto/create-ptp.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ClientProxy } from '@nestjs/microservices';
import * as XLSX from 'xlsx';
import { PTPStatus, PaymentSource } from '@prisma/client';

@Injectable()
export class PtpService {
  constructor(
    private prisma: PrismaService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  // ─── PTP CRUD ───────────────────────────────────────────────────────────────
  async createPtp(createPtpDto: CreatePtpDto, userId: string) {
    const ptp = await this.prisma.pTP.create({
      data: {
        ...createPtpDto,
        promisedDate: new Date(createPtpDto.promisedDate),
        createdById: userId,
      },
    });

    const users = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT first_name as "firstName", last_name as "lastName" FROM auth.users WHERE id = '${userId}'`
    );
    const user = users[0];
    const fullName = user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() : 'Неизвестный';

    return {
      id: ptp.id,
      debtorId: ptp.debtorId,
      contractId: ptp.contractId,
      promisedAmount: ptp.promisedAmount,
      promisedDate: ptp.promisedDate,
      status: 'pending',
      agentId: userId,
      agent: {
        id: userId,
        fullName,
      },
      createdAt: ptp.createdAt,
    };
  }

  async findAllPtps() {
    return this.prisma.pTP.findMany({
      orderBy: { promisedDate: 'asc' },
    });
  }

  async findOnePtp(id: string) {
    const ptp = await this.prisma.pTP.findUnique({
      where: { id },
      include: { payments: true },
    });
    if (!ptp) {
      throw new NotFoundException('Обещание платежа (PTP) не найдено');
    }
    return ptp;
  }

  async updatePtp(id: string, data: Partial<CreatePtpDto>) {
    await this.findOnePtp(id);
    return this.prisma.pTP.update({
      where: { id },
      data: {
        ...data,
        promisedDate: data.promisedDate ? new Date(data.promisedDate) : undefined,
      },
    });
  }

  async fulfillPtp(id: string) {
    await this.findOnePtp(id);
    return this.prisma.pTP.update({
      where: { id },
      data: { status: 'FULFILLED' as PTPStatus },
    });
  }

  async breakPtp(id: string) {
    await this.findOnePtp(id);
    return this.prisma.pTP.update({
      where: { id },
      data: { status: 'BROKEN' as PTPStatus },
    });
  }

  async findUpcomingPtps() {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    return this.prisma.pTP.findMany({
      where: {
        status: 'PENDING' as PTPStatus,
        promisedDate: {
          gte: today,
          lte: nextWeek,
        },
      },
      orderBy: { promisedDate: 'asc' },
    });
  }

  async findPtpsByDebtor(debtorId: string) {
    const ptps = await this.prisma.pTP.findMany({
      where: { debtorId },
      orderBy: { createdAt: 'desc' },
    });

    const userIds = [...new Set(ptps.map(p => p.createdById).filter(id => id))];
    let users: any[] = [];
    if (userIds.length > 0) {
      users = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT id, first_name as "firstName", last_name as "lastName" FROM auth.users WHERE id IN (${userIds.map(id => `'${id}'`).join(',')})`
      );
    }
    const userMap = new Map(users.map(u => [u.id, u]));

    const statusMap: Record<string, string> = {
      'PENDING': 'pending',
      'FULFILLED': 'kept',
      'PARTIAL': 'partial',
      'BROKEN': 'broken',
    };

    return ptps.map(p => {
      const user = userMap.get(p.createdById);
      const fullName = user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() : 'Неизвестный';
      return {
        id: p.id,
        debtorId: p.debtorId,
        contractId: p.contractId,
        promisedAmount: p.promisedAmount,
        promisedDate: p.promisedDate,
        status: statusMap[p.status] || p.status.toLowerCase(),
        agentId: p.createdById,
        agent: {
          id: p.createdById,
          fullName,
        },
        createdAt: p.createdAt,
      };
    });
  }

  // ─── PAYMENTS CRUD ──────────────────────────────────────────────────────────
  async findAllPayments() {
    return this.prisma.payment.findMany({
      orderBy: { paymentDate: 'desc' },
    });
  }

  async createPayment(createPaymentDto: CreatePaymentDto) {
    if (createPaymentDto.externalId) {
      const existing = await this.prisma.payment.findUnique({
        where: { externalId: createPaymentDto.externalId },
      });
      if (existing) {
        console.warn(
          `Payment with externalId ${createPaymentDto.externalId} already exists. Skipping.`,
        );
        return existing;
      }
    }

    const payment = await this.prisma.$transaction(async (tx) => {
      // 1. Создаем платеж
      const p = await tx.payment.create({
        data: {
          contractId: createPaymentDto.contractId,
          ptpId: createPaymentDto.ptpId || null,
          amount: createPaymentDto.amount,
          paymentDate: createPaymentDto.paymentDate
            ? new Date(createPaymentDto.paymentDate)
            : new Date(),
          paymentSource: (createPaymentDto.paymentSource || 'BANK') as PaymentSource,
          externalId: createPaymentDto.externalId || null,
        },
      });

      // 2. Автоматический линк PTP, если ID не передан
      let targetPtpId = createPaymentDto.ptpId;
      if (!targetPtpId) {
        const activePtp = await tx.pTP.findFirst({
          where: {
            contractId: createPaymentDto.contractId,
            status: 'PENDING' as PTPStatus,
          },
          orderBy: { promisedDate: 'asc' },
        });
        if (activePtp) {
          targetPtpId = activePtp.id;
          await tx.payment.update({
            where: { id: p.id },
            data: { ptpId: targetPtpId },
          });
        }
      }

      // 3. Обновление статуса PTP
      if (targetPtpId) {
        const ptp = await tx.pTP.findUnique({
          where: { id: targetPtpId },
        });

        if (ptp) {
          const ptpPayments = await tx.payment.findMany({
            where: { ptpId: targetPtpId },
          });
          const totalPaid = ptpPayments.reduce((sum, curr) => sum + curr.amount, 0);

          const newStatus = (totalPaid >= ptp.promisedAmount ? 'FULFILLED' : 'PARTIAL') as PTPStatus;
          await tx.pTP.update({
            where: { id: targetPtpId },
            data: { status: newStatus },
          });
        }
      }

      return p;
    });

    // 4. Публикуем NATS событие payment.received
    this.natsClient.emit('payment.received', {
      contractId: payment.contractId,
      amount: payment.amount,
      paymentId: payment.id,
      paymentDate: payment.paymentDate.toISOString(),
    });

    return payment;
  }

  // ─── BANK STATEMENT SPREADSHEET IMPORT ─────────────────────────────────────
  async importPayments(fileBuffer: Buffer) {
    console.log('Importing payments from bank statement...');
    try {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<any>(worksheet);

      let importedCount = 0;
      let skippedCount = 0;

      for (const row of rows) {
        const contractId = String(row.contractId || row['ID договора'] || '').trim();
        const amount = parseFloat(row.amount || row['Сумма платежа'] || '0');
        const paymentDateRaw = row.paymentDate || row['Дата платежа'];
        const paymentSource = String(row.paymentSource || row['Источник платежа'] || 'BANK').trim();
        const externalId = String(row.externalId || row['ID транзакции'] || '').trim() || null;

        console.log(
          'Parsed row in importPayments:',
          JSON.stringify(row),
          'contractId:',
          contractId,
          'amount:',
          amount,
        );

        if (!contractId || !amount) {
          skippedCount++;
          continue;
        }

        try {
          await this.createPayment({
            contractId,
            amount,
            paymentDate: paymentDateRaw ? new Date(paymentDateRaw).toISOString() : undefined,
            paymentSource,
            externalId,
          });
          importedCount++;
        } catch (e) {
          console.error(`Failed to import row: ${e.message}`);
          skippedCount++;
        }
      }

      return { success: true, importedCount, skippedCount };
    } catch (e) {
      console.error('Error importing payments:', e);
      throw new Error(`Ошибка при разборе файла: ${e.message}`);
    }
  }

  // ─── DAILY CRON CHECK BROKEN PTP ───────────────────────────────────────────
  async checkBrokenPtps() {
    console.log('Running checkBrokenPtps daily check...');
    try {
      // Ищем PTP, у которых promisedDate меньше текущей даты, и статус PENDING или PARTIAL
      const brokenPtps = await this.prisma.pTP.findMany({
        where: {
          status: { in: ['PENDING' as PTPStatus, 'PARTIAL' as PTPStatus] },
          promisedDate: { lt: new Date() },
        },
      });

      console.log(`Found ${brokenPtps.length} overdue PTPs to mark as BROKEN`);
      const processed = [];

      for (const ptp of brokenPtps) {
        const updated = await this.prisma.pTP.update({
          where: { id: ptp.id },
          data: { status: 'BROKEN' as PTPStatus },
        });

        // Отправка NATS события ptp.broken
        this.natsClient.emit('ptp.broken', {
          ptpId: updated.id,
          debtorId: updated.debtorId,
          contractId: updated.contractId,
          promisedAmount: updated.promisedAmount,
          promisedDate: updated.promisedDate.toISOString(),
        });

        processed.push(updated);
      }

      return { count: processed.length, ptps: processed };
    } catch (e) {
      console.error(`Error checking broken PTPs: ${e.message}`);
      throw e;
    }
  }
}
