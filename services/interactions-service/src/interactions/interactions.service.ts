import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { CreateScriptDto } from './dto/create-script.dto';
import { UpdateScriptDto } from './dto/update-script.dto';

@Injectable()
export class InteractionsService {
  constructor(private prisma: PrismaService) {}

  // ─── INTERACTIONS ───────────────────────────────────────────────────────────
  async createInteraction(createInteractionDto: CreateInteractionDto, userId: string) {
    return this.prisma.interaction.create({
      data: {
        ...createInteractionDto,
        userId,
      },
    });
  }

  async findAllInteractions() {
    return this.prisma.interaction.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findInteractionsByDebtor(debtorId: string) {
    return this.prisma.interaction.findMany({
      where: { debtorId },
      orderBy: { createdAt: 'desc' },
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
          direction: 'SYSTEM',
          status: 'SYSTEM',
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
