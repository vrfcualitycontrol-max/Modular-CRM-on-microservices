import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DebtorsService } from './debtors.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

describe('DebtorsService', () => {
  let service: DebtorsService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  const mockDebtor = { id: 'd-1', firstName: 'John', lastName: 'Doe', phone: '123', deletedAt: null };
  const mockContract = {
    id: 'c-1',
    contractNumber: '111-222',
    debtorId: 'd-1',
    totalAmount: 100000,
    remainingAmount: 80000,
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let mockPrisma: any;
  let mockNats: any;

  beforeEach(async () => {
    mockPrisma = {
      debtor: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      contract: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      debtorHistory: {
        createMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(async (cb) => {
        if (typeof cb === 'function') {
          return cb(mockPrisma);
        }
        return Promise.all(cb);
      }),
    };

    mockNats = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DebtorsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: 'NATS_SERVICE', useValue: mockNats },
      ],
    }).compile();

    service = module.get<DebtorsService>(DebtorsService);
    prisma = module.get(PrismaService);
    natsClient = module.get('NATS_SERVICE');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllDebtors', () => {
    it('should return paginated list of debtors', async () => {
      prisma.debtor.findMany.mockResolvedValue([mockDebtor] as any);
      prisma.debtor.count.mockResolvedValue(1);

      const result = await service.findAllDebtors({ page: 1, pageSize: 10 });

      expect(result.data).toEqual([
        {
          id: 'd-1',
          firstName: 'John',
          lastName: 'Doe',
          phone: '123',
          fullName: 'Doe John',
          contracts: [],
          deletedAt: null,
        },
      ]);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findOneDebtor', () => {
    it('should return debtor if found and not deleted', async () => {
      prisma.debtor.findFirst.mockResolvedValue(mockDebtor as any);

      const result = await service.findOneDebtor('d-1');

      expect(result).toBeDefined();
      expect(result.id).toBe('d-1');
    });

    it('should throw NotFoundException if debtor not found', async () => {
      prisma.debtor.findFirst.mockResolvedValue(null);

      await expect(service.findOneDebtor('d-not-exists')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createDebtor', () => {
    it('should create new debtor and emit NATS event', async () => {
      const createDto = {
        firstName: 'John',
        lastName: 'Doe',
        phone: '123456789',
      };
      prisma.debtor.create.mockResolvedValue({
        id: 'd-new',
        ...createDto,
        createdAt: new Date(),
      } as any);

      const result = await service.createDebtor(createDto, 'usr-admin');

      expect(prisma.debtor.create).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('debtor.created', expect.any(Object));
      expect(result.id).toBe('d-new');
    });
  });

  describe('softDeleteDebtor', () => {
    it('should mark deletedAt field', async () => {
      prisma.debtor.findFirst.mockResolvedValue(mockDebtor as any);
      prisma.debtor.update.mockResolvedValue({ ...mockDebtor, deletedAt: new Date() } as any);

      await service.softDeleteDebtor('d-1');

      expect(prisma.debtor.update).toHaveBeenCalledWith({
        where: { id: 'd-1' },
        data: { deletedAt: expect.any(Date) },
      });
    });
  });

  describe('createContract', () => {
    it('should create a contract and emit NATS event', async () => {
      prisma.debtor.findFirst.mockResolvedValue(mockDebtor);
      prisma.contract.findUnique.mockResolvedValue(null);
      prisma.contract.create.mockResolvedValue(mockContract);

      const result = await service.createContract({
        contractNumber: '111-222',
        debtorId: 'd-1',
        totalAmount: 100000,
      });

      expect(prisma.contract.create).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('contract.created', expect.any(Object));
      expect(result.id).toBe(mockContract.id);
    });
  });

  describe('updateContract', () => {
    it('should update a contract and log status change to debtorHistory', async () => {
      prisma.contract.findUnique.mockResolvedValue(mockContract);
      prisma.contract.update.mockResolvedValue({
        ...mockContract,
        status: 'PAID',
      });

      const result = await service.updateContract('c-1', { status: 'PAID' }, 'agent-1');

      expect(prisma.contract.update).toHaveBeenCalled();
      expect(prisma.debtorHistory.createMany).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('contract.status_changed', expect.any(Object));
      expect(result.status).toBe('paid');
    });
  });
});
