import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let prisma: any;

  const mockPrisma = {
    $queryRaw: jest.fn(),
    $queryRawUnsafe: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboard', () => {
    it('should return KPI dashboard metrics', async () => {
      // Mock the database query returns sequentially
      prisma.$queryRaw
        .mockResolvedValueOnce([{ val: 500000 }]) // totalDebt
        .mockResolvedValueOnce([{ val: 20000 }])  // collectedThisMonth
        .mockResolvedValueOnce([{ val: 15000 }])  // collectedLastMonth
        .mockResolvedValueOnce([{ val: 40000 }])  // totalCollected
        .mockResolvedValueOnce([{ val: 120 }])    // activeDebtors
        .mockResolvedValueOnce([{ val: 100 }])    // activeContracts
        .mockResolvedValueOnce([{ val: 85 }])     // ptpThisMonth
        .mockResolvedValueOnce([{ val: 95 }])     // ptpKeptRate
        .mockResolvedValueOnce([{ val: 10 }])     // tasksToday
        .mockResolvedValueOnce([{ val: 15 }])     // overdueTasksCount
        .mockResolvedValueOnce([{ val: 5 }])      // newDebtorsThisMonth
        .mockResolvedValueOnce([{ val: 30 }]);    // interactionsToday

      const result = await service.getDashboard();

      expect(result.totalDebt).toBe(500000);
      expect(result.collectedThisMonth).toBe(20000);
      expect(result.collectedLastMonth).toBe(15000);
      expect(result.collectionRate).toBe(8);
      expect(result.overdueTasksCount).toBe(15);
    });
  });

  describe('getCollectionRate', () => {
    it('should return monthly chart data by default', async () => {
      prisma.$queryRawUnsafe.mockResolvedValueOnce([
        { label: '2026-06', collected: 35000 },
        { label: '2026-07', collected: 20000 },
      ]);

      const result = await service.getCollectionRate('monthly');

      expect(result).toBeDefined();
      expect(result.length).toBe(2);
      expect(result[0].value).toBe(35000);
    });
  });

  describe('getPtpFulfillment', () => {
    it('should return ptp fulfillment rates', async () => {
      prisma.$queryRaw.mockResolvedValueOnce([{
        fulfilled: 75,
        partial: 5,
        broken: 10,
        pending: 10,
      }]);

      const result = await service.getPtpFulfillment();

      expect(result.fulfilled).toBe(75);
      expect(result.partial).toBe(5);
      expect(result.broken).toBe(10);
      expect(result.fulfillmentRate).toBe(88.89);
    });
  });

  describe('getPipelineConversion', () => {
    it('should return conversions for each stage', async () => {
      prisma.$queryRaw.mockResolvedValueOnce([
        { stageName: 'New', count: 10, totalDebt: 100000 },
        { stageName: 'PTP', count: 2, totalDebt: 50000 },
      ]);

      const result = await service.getPipelineConversion();

      expect(result.length).toBe(2);
      expect(result[0].stageName).toBe('New');
      expect(result[0].stageColor).toBe('#3b82f6');
      expect(result[0].count).toBe(10);
    });
  });

  describe('getInteractionStats', () => {
    it('should return interaction type statistics', async () => {
      prisma.$queryRaw.mockResolvedValueOnce([
        { type: 'CALL', direction: 'OUTBOUND', status: 'ANSWERED', count: 50 },
      ]);

      const result = await service.getInteractionStats();

      expect(result).toBeDefined();
      expect(result[0].type).toBe('call_outbound');
      expect(result[0].count).toBe(50);
    });
  });
});
