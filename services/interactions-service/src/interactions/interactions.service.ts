import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { CreateScriptDto } from './dto/create-script.dto';
import { UpdateScriptDto } from './dto/update-script.dto';

@Injectable()
export class InteractionsService {
  constructor(
    private prisma: PrismaService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  // ─── INTERACTIONS ───────────────────────────────────────────────────────────
  async createInteraction(dto: any, userId: string) {
    let type = 'SYSTEM';
    let direction = 'OUTBOUND';
    
    const feType = dto.type || '';
    if (feType.startsWith('call_')) {
      type = 'CALL';
      direction = feType.endsWith('inbound') ? 'INBOUND' : 'OUTBOUND';
    } else if (feType === 'meeting') {
      type = 'MEET';
    } else if (feType) {
      type = feType.toUpperCase();
    }

    const status = (dto.result || dto.status || 'SYSTEM').toUpperCase();
    const comment = dto.notes || dto.comment || '';

    const result = await this.prisma.interaction.create({
      data: {
        debtorId: dto.debtorId,
        userId,
        type,
        direction,
        status,
        comment,
      },
    });

    // Publish event
    this.natsClient.emit('interaction.created', {
      id: result.id,
      debtorId: result.debtorId,
      userId: result.userId,
      type: result.type,
      direction: result.direction,
      status: result.status,
      comment: result.comment,
      createdAt: result.createdAt.toISOString(),
    });

    return result;
  }

  async findAllInteractions() {
    return this.prisma.interaction.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findInteractionsByDebtor(debtorId: string) {
    const interactions = await this.prisma.interaction.findMany({
      where: { debtorId },
      orderBy: { createdAt: 'desc' },
    });

    const userIds = [...new Set(interactions.map(i => i.userId).filter(id => id && id !== 'system'))];
    
    let users: any[] = [];
    if (userIds.length > 0) {
      users = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT id, first_name as "firstName", last_name as "lastName" FROM auth.users WHERE id IN (${userIds.map(id => `'${id}'`).join(',')})`
      );
    }
    const userMap = new Map(users.map(u => [u.id, u]));

    return interactions.map(i => {
      const user = userMap.get(i.userId);
      const fullName = user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() : (i.userId === 'system' ? 'Система' : 'Неизвестный');
      
      let type = i.type.toLowerCase();
      if (type === 'call') {
        type = i.direction === 'INBOUND' ? 'call_inbound' : 'call_outbound';
      } else if (type === 'meet') {
        type = 'meeting';
      }

      const result = i.status.toLowerCase();

      return {
        id: i.id,
        debtorId: i.debtorId,
        type,
        result,
        notes: i.comment || '',
        agentId: i.userId,
        agent: {
          id: i.userId,
          fullName,
        },
        createdAt: i.createdAt,
      };
    });
  }

  async findOneInteraction(id: string) {
    const interaction = await this.prisma.interaction.findUnique({
      where: { id },
    });
    if (!interaction) {
      throw new NotFoundException('Запись о взаимодействии не найдена');
    }
    return interaction;
  }

  async deleteInteraction(id: string) {
    await this.findOneInteraction(id);
    return this.prisma.interaction.delete({
      where: { id },
    });
  }

  // ─── SCRIPTS ────────────────────────────────────────────────────────────────
  async createScript(createScriptDto: CreateScriptDto) {
    return this.prisma.script.create({
      data: createScriptDto,
    });
  }

  async findAllScripts() {
    return this.prisma.script.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneScript(id: string) {
    const script = await this.prisma.script.findUnique({
      where: { id },
    });
    if (!script) {
      throw new NotFoundException('Скрипт не найден');
    }
    return script;
  }

  async updateScript(id: string, updateScriptDto: UpdateScriptDto) {
    await this.findOneScript(id);
    return this.prisma.script.update({
      where: { id },
      data: updateScriptDto,
    });
  }

  async deleteScript(id: string) {
    await this.findOneScript(id);
    return this.prisma.script.delete({
      where: { id },
    });
  }

  // ─── NATS SUBSCRIPTIONS ──────────────────────────────────────────────────────
  async handlePipelineMoved(data: {
    contractId: string;
    debtorId: string;
    fromStageName: string | null;
    toStageName: string;
    movedById: string;
    movedAt: string;
  }) {
    console.log(`Received pipeline.moved event for contract ${data.contractId}, debtor ${data.debtorId}`);
    if (!data.debtorId) {
      console.warn('Skipping interaction log: debtorId is empty in NATS message');
      return;
    }
    try {
      const comment = `Договор ${data.contractId} перемещен из стадии "${data.fromStageName || 'Начало'}" в "${data.toStageName}"`;
      await this.prisma.interaction.create({
        data: {
          debtorId: data.debtorId,
          userId: data.movedById || 'system',
          type: 'SYSTEM',
          direction: 'OUTBOUND',
          status: 'OTHER',
          comment,
          createdAt: new Date(data.movedAt),
        },
      });
      console.log(`Log system interaction for debtor ${data.debtorId}`);
    } catch (e) {
      console.error(`Error saving pipeline.moved interaction: ${e.message}`);
    }
  }
}
