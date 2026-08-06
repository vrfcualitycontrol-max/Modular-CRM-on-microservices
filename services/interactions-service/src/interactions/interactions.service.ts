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
    // ── Маппинг типа взаимодействия ─────────────────────────────────────────
    // Фронтенд присылает: call_outbound | call_inbound | sms | email | meeting | letter | whatsapp
    // БД хранит: CALL | SMS | EMAIL | MEET | SYSTEM
    let type = 'SYSTEM';
    let direction = 'OUTBOUND';

    const feType = (dto.type || '').toLowerCase();
    if (feType === 'call_outbound') {
      type = 'CALL';
      direction = 'OUTBOUND';
    } else if (feType === 'call_inbound') {
      type = 'CALL';
      direction = 'INBOUND';
    } else if (feType === 'sms') {
      type = 'SMS';
      direction = 'OUTBOUND';
    } else if (feType === 'email') {
      type = 'EMAIL';
      direction = 'OUTBOUND';
    } else if (feType === 'meeting') {
      type = 'MEET';
      direction = 'OUTBOUND';
    } else if (feType === 'letter') {
      type = 'EMAIL'; // письмо → EMAIL
      direction = 'OUTBOUND';
    } else if (feType === 'whatsapp') {
      type = 'SMS'; // WhatsApp → SMS
      direction = 'OUTBOUND';
    } else if (feType === 'call') {
      type = 'CALL';
      // если direction уже передан — используем его
      direction = (dto.direction || 'OUTBOUND').toUpperCase();
    } else if (['sms', 'email', 'meet', 'system'].includes(feType)) {
      type = feType.toUpperCase();
    } else if (dto.type) {
      type = dto.type.toUpperCase();
    }

    // Переопределяем direction если явно передан
    if (dto.direction && dto.direction !== direction) {
      direction = dto.direction.toUpperCase();
    }

    // ── Маппинг результата ────────────────────────────────────────────────────
    // Фронтенд присылает result: answered | no_answer | promised_to_pay | refused | ...
    // БД хранит status: ANSWERED | NO_ANSWER | BUSY | FAILED | OTHER | SYSTEM
    const resultToStatus: Record<string, string> = {
      answered: 'ANSWERED',
      no_answer: 'NO_ANSWER',
      promised_to_pay: 'ANSWERED', // ответил + обещал
      refused: 'ANSWERED',         // ответил + отказался
      wrong_number: 'FAILED',
      busy: 'BUSY',
      partial_payment: 'ANSWERED',
      full_payment: 'ANSWERED',
      callback_requested: 'ANSWERED',
      other: 'OTHER',
    };

    let status = 'OTHER';
    const rawResult = (dto.result || dto.status || 'other').toLowerCase();
    if (resultToStatus[rawResult]) {
      status = resultToStatus[rawResult];
    } else {
      status = rawResult.toUpperCase();
    }

    // Допустимые статусы в БД
    const allowedStatuses = ['ANSWERED', 'NO_ANSWER', 'BUSY', 'FAILED', 'OTHER', 'SYSTEM'];
    if (!allowedStatuses.includes(status)) {
      status = 'OTHER';
    }

    // ── Комментарий ───────────────────────────────────────────────────────────
    const comment = dto.notes || dto.comment || '';

    const interaction = await this.prisma.interaction.create({
      data: {
        debtorId: dto.debtorId,
        userId,
        type,
        direction,
        status,
        comment,
      },
    });

    // Публикуем событие
    this.natsClient.emit('interaction.created', {
      id: interaction.id,
      debtorId: interaction.debtorId,
      userId: interaction.userId,
      type: interaction.type,
      direction: interaction.direction,
      status: interaction.status,
      comment: interaction.comment,
      createdAt: interaction.createdAt.toISOString(),
    });

    return interaction;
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
      users = await this.prisma.$queryRaw<any[]>`
        SELECT id, first_name as "firstName", last_name as "lastName"
        FROM auth.users
        WHERE id = ANY(${userIds}::text[])
      `;
    }
    const userMap = new Map(users.map(u => [u.id, u]));

    // Результаты: маппинг статуса БД → result для фронтенда
    const statusToResult: Record<string, string> = {
      ANSWERED: 'answered',
      NO_ANSWER: 'no_answer',
      BUSY: 'busy',
      FAILED: 'wrong_number',
      OTHER: 'other',
      SYSTEM: 'other',
    };

    return interactions.map(i => {
      const user = userMap.get(i.userId);
      const fullName = user
        ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
        : i.userId === 'system' || i.userId === 'system-contract-created' || i.userId.startsWith('system')
          ? 'Система'
          : 'Неизвестный';

      // Тип: CALL + INBOUND/OUTBOUND → call_inbound / call_outbound
      let type = i.type.toLowerCase();
      if (type === 'call') {
        type = i.direction === 'INBOUND' ? 'call_inbound' : 'call_outbound';
      } else if (type === 'meet') {
        type = 'meeting';
      }

      // Не показываем системные взаимодействия в истории (они записываются при движении pipeline)
      // но если явно запрашиваем — оставляем
      const result = statusToResult[i.status] ?? i.status.toLowerCase();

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
