import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStageDto } from './dto/create-stage.dto';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class PipelineService {
  constructor(
    private prisma: PrismaService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  async getStages() {
    return this.prisma.pipelineStage.findMany({
      orderBy: { order: 'asc' },
    });
  }

  async createStage(createStageDto: CreateStageDto) {
    return this.prisma.pipelineStage.create({
      data: createStageDto,
    });
  }

  async getContractsGroupedByStages() {
    const stages = await this.getStages();
    const pipelines = await this.prisma.contractPipeline.findMany();

    return stages.map((stage) => {
      const stageContracts = pipelines
        .filter((p) => p.stageId === stage.id)
        .map((p) => ({
          contractId: p.contractId,
          movedById: p.movedById,
          movedAt: p.movedAt,
        }));

      return {
        stageId: stage.id,
        stageName: stage.name,
        description: stage.description,
        order: stage.order,
        contracts: stageContracts,
      };
    });
  }

  async moveContract(contractId: string, targetStageId: string, userId: string) {
    // 1. Проверяем существование стадии
    const targetStage = await this.prisma.pipelineStage.findUnique({
      where: { id: targetStageId },
    });
    if (!targetStage) {
      throw new NotFoundException('Целевая стадия воронки не найдена');
    }

    // 2. Ищем старую стадию
    const oldPipeline = await this.prisma.contractPipeline.findUnique({
      where: { contractId },
      include: { stage: true },
    });

    const oldStageId = oldPipeline?.stageId || null;
    const oldStageName = oldPipeline?.stage?.name || null;

    // 3. Перемещаем/создаем
    let debtorId = oldPipeline?.debtorId;
    if (!debtorId) {
      const dbContracts = await this.prisma.$queryRaw<any[]>`
        SELECT debtor_id as "debtorId" FROM debtors.contracts WHERE id = ${contractId}
      `;
      debtorId = dbContracts[0]?.debtorId || '';
    }

    const moved = await this.prisma.contractPipeline.upsert({
      where: { contractId },
      create: {
        contractId,
        debtorId,
        stageId: targetStageId,
        movedById: userId,
      },
      update: {
        stageId: targetStageId,
        movedById: userId,
        movedAt: new Date(),
      },
      include: {
        stage: true,
      },
    });

    // 4. Публикуем событие pipeline.moved
    this.natsClient.emit('pipeline.moved', {
      contractId,
      debtorId: moved.debtorId,
      fromStageId: oldStageId,
      fromStageName: oldStageName,
      toStageId: moved.stage.id,
      toStageName: moved.stage.name,
      movedById: userId,
      movedAt: moved.movedAt.toISOString(),
    });

    return moved;
  }

  async updateStage(id: string, updateStageDto: any) {
    const stage = await this.prisma.pipelineStage.findUnique({
      where: { id },
    });
    if (!stage) {
      throw new NotFoundException('Стадия воронки не найдена');
    }
    return this.prisma.pipelineStage.update({
      where: { id },
      data: updateStageDto,
    });
  }

  async getPipelineStats() {
    const stats = await this.prisma.$queryRaw<any[]>`
      SELECT 
        s.id as "stageId",
        s.name as "stageName",
        COUNT(p.contract_id)::int as "contractsCount",
        COALESCE(SUM(c.remaining_amount), 0)::float as "totalDebt"
      FROM pipeline.pipeline_stages s
      LEFT JOIN pipeline.contract_pipelines p ON p.stage_id = s.id
      LEFT JOIN debtors.contracts c ON c.id = p.contract_id
      GROUP BY s.id, s.name, s.order
      ORDER BY s.order ASC
    `;
    return stats;
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  async handleContractCreated(data: {
    contractId: string;
    contractNumber: string;
    debtorId: string;
  }) {
    console.log(
      `Received contract.created event for contract ${data.contractNumber} (${data.contractId})`,
    );
    try {
      // Ищем стадию "New" или "Новый" (по имени или по order = 0)
      let defaultStage = await this.prisma.pipelineStage.findFirst({
        where: { name: { in: ['New', 'Новый'] } },
      });

      if (!defaultStage) {
        defaultStage = await this.prisma.pipelineStage.findFirst({
          orderBy: { order: 'asc' },
        });
      }

      if (!defaultStage) {
        console.error('No pipeline stages found to place new contract!');
        return;
      }

      const moved = await this.prisma.contractPipeline.upsert({
        where: { contractId: data.contractId },
        create: {
          contractId: data.contractId,
          debtorId: data.debtorId || '',
          stageId: defaultStage.id,
          movedById: 'system-contract-created',
        },
        update: {
          debtorId: data.debtorId || '',
          stageId: defaultStage.id,
          movedById: 'system-contract-created',
          movedAt: new Date(),
        },
      });

      console.log(`Placed contract ${data.contractId} on stage ${defaultStage.name}`);
    } catch (e) {
      console.error(`Error processing contract.created for ${data.contractId}:`, e.message);
    }
  }
}
