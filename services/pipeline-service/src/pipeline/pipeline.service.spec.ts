import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PipelineService } from './pipeline.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

describe('PipelineService', () => {
  let service: PipelineService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  beforeEach(async () => {
    const mockPrisma = {
      pipelineStage: {
        findMany: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      contractPipeline: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
      },
    };

    const mockNats = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PipelineService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: 'NATS_SERVICE', useValue: mockNats },
      ],
    }).compile();

    service = module.get<PipelineService>(PipelineService);
    prisma = module.get(PrismaService);
    natsClient = module.get('NATS_SERVICE');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getStages', () => {
    it('should return all stages ordered by order asc', async () => {
      const mockStages = [
        { id: 'st-1', name: 'New', order: 1 },
        { id: 'st-2', name: 'In Progress', order: 2 },
      ];
      prisma.pipelineStage.findMany.mockResolvedValue(mockStages as any);

      const result = await service.getStages();

      expect(result).toEqual(mockStages);
      expect(prisma.pipelineStage.findMany).toHaveBeenCalledWith({
        orderBy: { order: 'asc' },
      });
    });
  });

  describe('moveContract', () => {
    it('should throw NotFoundException if target stage does not exist', async () => {
      prisma.pipelineStage.findUnique.mockResolvedValue(null);

      await expect(service.moveContract('c-1', 'st-wrong', 'usr-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should upsert contract stage and emit pipeline.moved NATS event', async () => {
      const mockStage = { id: 'st-2', name: 'Work' };
      const oldPipeline = {
        contractId: 'c-1',
        stageId: 'st-1',
        debtorId: 'd-1',
        stage: { name: 'New' },
      };
      const mockMoved = {
        contractId: 'c-1',
        debtorId: 'd-1',
        stageId: 'st-2',
        movedById: 'usr-1',
        movedAt: new Date(),
        stage: mockStage,
      };

      prisma.pipelineStage.findUnique.mockResolvedValue(mockStage as any);
      prisma.contractPipeline.findUnique.mockResolvedValue(oldPipeline as any);
      prisma.contractPipeline.upsert.mockResolvedValue(mockMoved as any);

      const result = await service.moveContract('c-1', 'st-2', 'usr-1');

      expect(prisma.contractPipeline.upsert).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('pipeline.moved', expect.any(Object));
      expect(result.stageId).toBe('st-2');
    });
  });

  describe('createStage', () => {
    it('should create a pipeline stage', async () => {
      const mockStage = { id: 'st-new', name: 'Negotiation', order: 3, color: '#f00' };
      prisma.pipelineStage.create.mockResolvedValue(mockStage);

      const result = await service.createStage({
        name: 'Negotiation',
        order: 3,
        color: '#f00',
      });

      expect(prisma.pipelineStage.create).toHaveBeenCalled();
      expect(result.name).toBe('Negotiation');
    });
  });

  describe('updateStage', () => {
    it('should update a pipeline stage', async () => {
      const mockStage = { id: 'st-1', name: 'Negotiation', order: 3, color: '#f00' };
      prisma.pipelineStage.findUnique.mockResolvedValue(mockStage);
      prisma.pipelineStage.update.mockResolvedValue({
        ...mockStage,
        name: 'Negotiation Updated',
      });

      const result = await service.updateStage('st-1', { name: 'Negotiation Updated' });

      expect(prisma.pipelineStage.update).toHaveBeenCalled();
      expect(result.name).toBe('Negotiation Updated');
    });
  });
});
