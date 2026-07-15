import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { InteractionsService } from './interactions.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

describe('InteractionsService', () => {
  let service: InteractionsService;
  let prisma: any;
  let natsClient: jest.Mocked<ClientProxy>;

  const mockInteraction = {
    id: 'int-1',
    debtorId: 'debtor-1',
    userId: 'agent-1',
    type: 'CALL',
    direction: 'OUTBOUND',
    status: 'ANSWERED',
    comment: 'Notes here',
    createdAt: new Date(),
  };

  const mockScript = {
    id: 'script-1',
    title: 'Greeting Script',
    content: 'Hello, this is CRM calling...',
    category: 'DEFAULT',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrisma = {
    interaction: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    script: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $queryRawUnsafe: jest.fn().mockResolvedValue([{ id: 'agent-1', firstName: 'Jane', lastName: 'Doe' }]),
  };

  const mockNats = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InteractionsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: 'NATS_SERVICE', useValue: mockNats },
      ],
    }).compile();

    service = module.get<InteractionsService>(InteractionsService);
    prisma = module.get(PrismaService);
    natsClient = module.get('NATS_SERVICE');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createInteraction', () => {
    it('should create an interaction and emit NATS event', async () => {
      prisma.interaction.create.mockResolvedValue(mockInteraction);

      const result = await service.createInteraction({
        debtorId: 'debtor-1',
        type: 'call_outbound',
        result: 'answered',
        notes: 'Notes here',
      }, 'agent-1');

      expect(prisma.interaction.create).toHaveBeenCalled();
      expect(natsClient.emit).toHaveBeenCalledWith('interaction.created', expect.any(Object));
      expect(result.id).toBe(mockInteraction.id);
    });
  });

  describe('findInteractionsByDebtor', () => {
    it('should return interactions for a debtor with full user names', async () => {
      prisma.interaction.findMany.mockResolvedValue([mockInteraction]);

      const result = await service.findInteractionsByDebtor('debtor-1');

      expect(prisma.interaction.findMany).toHaveBeenCalledWith({
        where: { debtorId: 'debtor-1' },
        orderBy: { createdAt: 'desc' },
      });
      expect(result[0].agent.fullName).toBe('Doe Jane');
    });
  });

  describe('findAllScripts', () => {
    it('should return all scripts', async () => {
      prisma.script.findMany.mockResolvedValue([mockScript]);

      const result = await service.findAllScripts();

      expect(prisma.script.findMany).toHaveBeenCalled();
      expect(result[0].id).toBe(mockScript.id);
    });
  });

  describe('createScript', () => {
    it('should create a script', async () => {
      prisma.script.create.mockResolvedValue(mockScript);

      const result = await service.createScript({
        title: 'Greeting Script',
        content: 'Hello, this is CRM calling...',
        category: 'DEFAULT',
      });

      expect(prisma.script.create).toHaveBeenCalled();
      expect(result.title).toBe(mockScript.title);
    });
  });

  describe('updateScript', () => {
    it('should update a script', async () => {
      prisma.script.findUnique.mockResolvedValue(mockScript);
      prisma.script.update.mockResolvedValue({
        ...mockScript,
        title: 'Updated Script',
      });

      const result = await service.updateScript('script-1', { title: 'Updated Script' });

      expect(prisma.script.update).toHaveBeenCalled();
      expect(result.title).toBe('Updated Script');
    });

    it('should throw NotFoundException if script not found', async () => {
      prisma.script.findUnique.mockResolvedValue(null);

      await expect(service.updateScript('invalid-id', { title: 'Updated Script' })).rejects.toThrow(NotFoundException);
    });
  });
});
