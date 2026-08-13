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

    const mappedData = data.map(debtor => ({
      ...debtor,
      fullName: `${debtor.lastName || ''} ${debtor.firstName || ''} ${debtor.middleName || ''}`.trim(),
      contracts: debtor.contracts ? debtor.contracts.map(c => ({
        ...c,
        status: c.status.toLowerCase(),
      })) : [],
    }));

    return {
      data: mappedData,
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

    return {
      ...debtor,
      fullName: `${debtor.lastName || ''} ${debtor.firstName || ''} ${debtor.middleName || ''}`.trim(),
      contracts: debtor.contracts ? debtor.contracts.map(c => ({
        ...c,
        status: c.status.toLowerCase(),
      })) : [],
    };
  }

  async createDebtor(dto: any, userId: string) {
    let firstName = dto.firstName || '';
    let lastName = dto.lastName || '';
    let middleName = dto.middleName || '';

    if (dto.fullName && (!firstName || !lastName)) {
      const parts = dto.fullName.trim().split(/\s+/);
      if (parts.length >= 3) {
        lastName = parts[0];
        firstName = parts[1];
        middleName = parts.slice(2).join(' ');
      } else if (parts.length === 2) {
        lastName = parts[0];
        firstName = parts[1];
      } else {
        firstName = parts[0] || '';
        lastName = '';
      }
    }

    const registrationAddress = dto.registrationAddress || dto.address || '';
    const actualAddress = dto.actualAddress || dto.address || '';

    const { fullName, address, notes, phone2, birthDate, ...rest } = dto;

    const debtor = await this.prisma.debtor.create({
      data: {
        ...rest,
        firstName,
        lastName,
        middleName: middleName || undefined,
        birthDate: birthDate ? new Date(birthDate) : undefined,
        registrationAddress: registrationAddress || undefined,
        actualAddress: actualAddress || undefined,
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

    return {
      ...debtor,
      fullName: `${debtor.lastName || ''} ${debtor.firstName || ''} ${debtor.middleName || ''}`.trim(),
    };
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
      const updateData: any = { ...updateDebtorDto };
      if (updateData.birthDate && typeof updateData.birthDate === 'string') {
        updateData.birthDate = new Date(updateData.birthDate);
      }
      const debtor = await tx.debtor.update({
        where: { id },
        data: updateData,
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
  async findAllContracts(query?: { search?: string; status?: string; page?: number; limit?: number }) {
    if (!query || (!query.page && !query.limit && !query.search && !query.status)) {
      return this.prisma.contract.findMany({
        include: { debtor: true },
      });
    }

    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status) {
      where.status = query.status.toUpperCase();
    }
    if (query.search) {
      where.OR = [
        { contractNumber: { contains: query.search, mode: 'insensitive' } },
        { debtor: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { debtor: { lastName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.contract.findMany({
        where,
        include: { debtor: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.contract.count({ where }),
    ]);

    const mappedData = data.map(c => ({
      ...c,
      status: c.status.toLowerCase(),
    }));

    return {
      data: mappedData,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneContract(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: { debtor: true },
    });

    if (!contract) {
      throw new NotFoundException('Контракт не найден');
    }

    return {
      ...contract,
      status: contract.status.toLowerCase(),
    };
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
        status: (((createContractDto as any).status || 'NEW') as string).toUpperCase() as any,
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

    return {
      ...contract,
      status: contract.status.toLowerCase(),
    };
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
    const current = await this.prisma.contract.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('Контракт не найден');
    }

    if (updateContractDto.status) {
      updateContractDto.status = updateContractDto.status.toUpperCase();
    }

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

    return {
      ...updated,
      status: updated.status.toLowerCase(),
    };
  }

  async updateContractStatus(id: string, status: string, userId: string) {
    return this.updateContract(id, { status }, userId);
  }

  async findContractsByDebtor(debtorId: string) {
    await this.findOneDebtor(debtorId);
    const contracts = await this.prisma.contract.findMany({
      where: { debtorId },
    });
    return contracts.map(c => ({
      ...c,
      status: c.status.toLowerCase(),
    }));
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

    return {
      ...contract,
      status: contract.status.toLowerCase(),
    };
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
