import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDebtorDto } from './dto/create-debtor.dto';
import { UpdateDebtorDto } from './dto/update-debtor.dto';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { ClientProxy } from '@nestjs/microservices';
import { UserRole } from '@crm/shared';

@Injectable()
export class DebtorsService {
  constructor(
    private prisma: PrismaService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  // ─── DEBTORS ────────────────────────────────────────────────────────────────
  async findAllDebtors(query: {
    search?: string;
    createdById?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 10;
    const skip = (page - 1) * pageSize;

    const where: any = { deletedAt: null };

    if (query.createdById) {
      where.createdById = query.createdById;
    }

    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.debtor.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { contracts: true },
      }),
      this.prisma.debtor.count({ where }),
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async findOneDebtor(id: string) {
    const debtor = await this.prisma.debtor.findFirst({
      where: { id, deletedAt: null },
      include: {
        contracts: true,
        history: {
          orderBy: { changedAt: 'desc' },
        },
      },
    });

    if (!debtor) {
      throw new NotFoundException('Должник не найден');
    }

    return debtor;
  }

  async createDebtor(createDebtorDto: CreateDebtorDto, userId: string) {
    const debtor = await this.prisma.debtor.create({
      data: {
        ...createDebtorDto,
        createdById: userId,
      },
    });

    // Публикация NATS-события
    this.natsClient.emit('debtor.created', {
      debtorId: debtor.id,
      firstName: debtor.firstName,
      lastName: debtor.lastName,
      middleName: debtor.middleName,
      phone: debtor.phone,
      createdById: userId,
      createdAt: debtor.createdAt.toISOString(),
    });

    return debtor;
  }

  async updateDebtor(id: string, updateDebtorDto: UpdateDebtorDto, userId: string) {
    const current = await this.findOneDebtor(id);

    const historyEntries = [];
    for (const key of Object.keys(updateDebtorDto)) {
      const val = (updateDebtorDto as any)[key];
      const currVal = (current as any)[key];
      if (val !== undefined && currVal !== val) {
        historyEntries.push({
          debtorId: id,
          changedField: key,
          oldValue: currVal ? String(currVal) : null,
          newValue: String(val),
          changedById: userId,
        });
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const debtor = await tx.debtor.update({
        where: { id },
        data: updateDebtorDto,
      });

      if (historyEntries.length > 0) {
        await tx.debtorHistory.createMany({
          data: historyEntries,
        });
      }

      return debtor;
    });

    // Публикация NATS-события
    this.natsClient.emit('debtor.updated', {
      debtorId: updated.id,
      changedFields: Object.keys(updateDebtorDto),
      updatedById: userId,
      updatedAt: updated.updatedAt.toISOString(),
    });

    return updated;
  }

  async softDeleteDebtor(id: string) {
    await this.findOneDebtor(id);
    return this.prisma.debtor.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ─── CONTRACTS ──────────────────────────────────────────────────────────────
  async findAllContracts() {
    return this.prisma.contract.findMany({
      include: { debtor: true },
    });
  }

  async findOneContract(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: { debtor: true },
    });

    if (!contract) {
      throw new NotFoundException('Контракт не найден');
    }

    return contract;
  }

  async createContract(createContractDto: CreateContractDto) {
    const existing = await this.prisma.contract.findUnique({
      where: { contractNumber: createContractDto.contractNumber },
    });

    if (existing) {
      throw new ConflictException('Контракт с таким номером договора уже существует');
    }

    // Проверяем существование должника
    await this.findOneDebtor(createContractDto.debtorId);

    const contract = await this.prisma.contract.create({
      data: {
        ...createContractDto,
        remainingAmount: createContractDto.totalAmount, // По умолчанию остаток равен сумме долга
      },
    });

    // Публикация NATS-события
    this.natsClient.emit('contract.created', {
      contractId: contract.id,
      contractNumber: contract.contractNumber,
      debtorId: contract.debtorId,
      totalAmount: contract.totalAmount,
      remainingAmount: contract.remainingAmount,
      assignedToId: contract.assignedToId || undefined,
      createdAt: contract.createdAt.toISOString(),
    });

    return contract;
  }

  emitContractCreated(contract: any) {
    this.natsClient.emit('contract.created', {
      contractId: contract.id,
      contractNumber: contract.contractNumber,
      debtorId: contract.debtorId,
      totalAmount: contract.totalAmount,
      remainingAmount: contract.remainingAmount,
      assignedToId: contract.assignedToId || undefined,
      createdAt:
        contract.createdAt instanceof Date ? contract.createdAt.toISOString() : contract.createdAt,
    });
  }

  async updateContract(id: string, updateContractDto: UpdateContractDto, userId: string) {
    const current = await this.findOneContract(id);

    const historyEntries = [];
    for (const key of Object.keys(updateContractDto)) {
      const val = (updateContractDto as any)[key];
      const currVal = (current as any)[key];
      if (val !== undefined && currVal !== val) {
        historyEntries.push({
          debtorId: current.debtorId,
          contractId: id,
          changedField: key,
          oldValue: currVal ? String(currVal) : null,
          newValue: String(val),
          changedById: userId,
        });
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const contract = await tx.contract.update({
        where: { id },
        data: updateContractDto,
      });

      if (historyEntries.length > 0) {
        await tx.debtorHistory.createMany({
          data: historyEntries,
        });
      }

      return contract;
    });

    // Если изменился статус, шлем ивент
    if (updateContractDto.status && updateContractDto.status !== current.status) {
      this.natsClient.emit('contract.status_changed', {
        contractId: updated.id,
        contractNumber: updated.contractNumber,
        debtorId: updated.debtorId,
        oldStatus: current.status,
        newStatus: updated.status,
        changedById: userId,
        changedAt: updated.updatedAt.toISOString(),
      });
    }

    return updated;
  }

  async updateContractStatus(id: string, status: string, userId: string) {
    return this.updateContract(id, { status }, userId);
  }

  async findContractsByDebtor(debtorId: string) {
    await this.findOneDebtor(debtorId);
    return this.prisma.contract.findMany({
      where: { debtorId },
    });
  }

  async findHistoryByDebtor(debtorId: string) {
    await this.findOneDebtor(debtorId);
    return this.prisma.debtorHistory.findMany({
      where: { debtorId },
      orderBy: { changedAt: 'desc' },
    });
  }

  async searchContractByNumber(contractNumber: string) {
    const contract = await this.prisma.contract.findFirst({
      where: { contractNumber: { contains: contractNumber, mode: 'insensitive' } },
      include: { debtor: true },
    });

    if (!contract) {
      throw new NotFoundException('Договор с таким номером не найден');
    }

    return contract;
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  async handlePaymentReceived(data: { contractId: string; amount: number; paymentId: string }) {
    console.log(
      `Received payment.received event for contract ${data.contractId}, amount: ${data.amount}`,
    );
    try {
      const contract = await this.findOneContract(data.contractId);
      const newRemaining = Math.max(0, contract.remainingAmount - data.amount);
      const newStatus = newRemaining === 0 ? 'PAID' : contract.status;

      await this.updateContract(
        contract.id,
        {
          remainingAmount: newRemaining,
          status: newStatus,
        },
        'system-payment-received',
      );
      console.log(
        `Updated contract ${contract.id}: remainingAmount=${newRemaining}, status=${newStatus}`,
      );
    } catch (e) {
      console.error(
        `Error processing payment.received for contract ${data.contractId}:`,
        e.message,
      );
    }
  }
}
