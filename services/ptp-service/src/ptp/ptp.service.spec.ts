import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PtpService } from './ptp.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

describe('PtpService', () => {
  let service: PtpService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  beforeEach(async () => {
    const mockPrisma = {
      pTP: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      payment: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb) => {
        if (typeof cb === 'function') {
          return cb(mockPrisma);
        }
        return Promise.all(cb);
      }),
      $queryRawUnsafe: jest.fn().mockResolvedValue([{ firstName: 'System', lastName: 'Admin' }]),
    };

    const mockNats = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PtpService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: 'NATS_SERVICE', useValue: mockNats },
      ],
    }).compile();

    service = module.get<PtpService>(PtpService);
    prisma = module.get(PrismaService);
    natsClient = module.get('NATS_SERVICE');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createPtp', () => {
    it('should create a new ptp record', async () => {
      const createDto = {
        contractId: 'c-1',
        debtorId: 'd-1',
        promisedAmount: 5000,
        promisedDate: '2026-07-01T12:00:00Z',
      };
      const mockCreated = {
        id: 'ptp-1',
        ...createDto,
        promisedDate: new Date(createDto.promisedDate),
        status: 'PENDING',
        createdById: 'usr-collector',
      };

      prisma.pTP.create.mockResolvedValue(mockCreated as any);

      const result = await service.createPtp(createDto as any, 'usr-collector');

      expect(prisma.pTP.create).toHaveBeenCalled();
      expect(result.id).toBe('ptp-1');
      expect(result.status).toBe('pending');
    });
  });

  describe('createPayment', () => {
    it('should create payment, link active PTP, update its status, and emit NATS event', async () => {
      const createPaymentDto = {
        contractId: 'c-1',
        amount: 5000,
        paymentSource: 'BANK',
      };

      const mockPayment = {
        id: 'pay-1',
        contractId: 'c-1',
        ptpId: 'ptp-1',
        amount: 5000,
        paymentDate: new Date(),
        paymentSource: 'BANK',
        externalId: null,
      };

      const mockPtp = {
        id: 'ptp-1',
        contractId: 'c-1',
        promisedAmount: 5000,
        status: 'PENDING',
      };

      // Mock sequence inside transaction
      prisma.payment.create.mockResolvedValue(mockPayment as any);
      prisma.pTP.findFirst.mockResolvedValue(mockPtp as any);
      prisma.payment.update.mockResolvedValue({} as any);
      prisma.pTP.findUnique.mockResolvedValue(mockPtp as any);
      prisma.payment.findMany.mockResolvedValue([{ amount: 5000 }] as any);
      prisma.pTP.update.mockResolvedValue({ ...mockPtp, status: 'FULFILLED' } as any);

      const result = await service.createPayment(createPaymentDto);

      expect(prisma.payment.create).toHaveBeenCalled();
      expect(prisma.pTP.findFirst).toHaveBeenCalledWith({
        where: { contractId: 'c-1', status: 'PENDING' },
        orderBy: { promisedDate: 'asc' },
      });
      expect(prisma.pTP.update).toHaveBeenCalledWith({
        where: { id: 'ptp-1' },
        data: { status: 'FULFILLED' },
      });
      expect(natsClient.emit).toHaveBeenCalledWith('payment.received', expect.any(Object));
      expect(result.id).toBe('pay-1');
    });
  });

  describe('checkBrokenPtps', () => {
    it('should find pending/partial PTPs that are overdue, mark them as BROKEN and emit NATS event', async () => {
      const mockOverduePtp = {
        id: 'ptp-2',
        debtorId: 'd-2',
        contractId: 'c-2',
        promisedAmount: 10000,
        promisedDate: new Date(),
        status: 'PENDING',
      };

      prisma.pTP.findMany.mockResolvedValue([mockOverduePtp]);
      prisma.pTP.update.mockResolvedValue({
        ...mockOverduePtp,
        status: 'BROKEN',
      });

      const result = await service.checkBrokenPtps();

      expect(prisma.pTP.findMany).toHaveBeenCalled();
      expect(prisma.pTP.update).toHaveBeenCalledWith({
        where: { id: 'ptp-2' },
        data: { status: 'BROKEN' },
      });
      expect(natsClient.emit).toHaveBeenCalledWith('ptp.broken', expect.any(Object));
      expect(result.count).toBe(1);
      expect(result.ptps[0].status).toBe('BROKEN');
    });
  });
});
