import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DebtorsService } from './debtors.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

describe('DebtorsService', () => {
  let service: DebtorsService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  beforeEach(async () => {
    const mockPrisma = {
      debtor: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      debtorHistory: {
        createMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb) => {
        if (typeof cb === 'function') {
          return cb(mockPrisma);
        }
        return Promise.all(cb);
      }),
    };

    const mockNats = {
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllDebtors', () => {
    it('should return paginated list of debtors', async () => {
      const mockDebtors = [{ id: 'd-1', firstName: 'John', lastName: 'Doe', phone: '123' }];
      prisma.debtor.findMany.mockResolvedValue(mockDebtors as any);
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
        },
      ]);
      expect(result.meta.total).toBe(1);
      expect(prisma.debtor.findMany).toHaveBeenCalled();
    });
  });

  describe('findOneDebtor', () => {
    it('should return debtor if found and not deleted', async () => {
      const mockDebtor = { id: 'd-1', firstName: 'John', lastName: 'Doe', deletedAt: null };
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
      const mockCreated = {
        id: 'd-new',
        ...createDto,
        createdAt: new Date(),
      };

      prisma.debtor.create.mockResolvedValue(mockCreated as any);

      const result = await service.createDebtor(createDto, 'usr-admin');

      expect(prisma.debtor.create).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('debtor.created', expect.any(Object));
      expect(result.id).toBe('d-new');
    });
  });

  describe('softDeleteDebtor', () => {
    it('should mark deletedAt field', async () => {
      const mockDebtor = { id: 'd-1', firstName: 'John', lastName: 'Doe', deletedAt: null };
      prisma.debtor.findFirst.mockResolvedValue(mockDebtor as any);
      prisma.debtor.update.mockResolvedValue({ ...mockDebtor, deletedAt: new Date() } as any);

      await service.softDeleteDebtor('d-1');

      expect(prisma.debtor.update).toHaveBeenCalledWith({
        where: { id: 'd-1' },
        data: { deletedAt: expect.any(Date) },
      });
    });
  });
});
