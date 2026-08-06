import { IsString, IsIn, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO для создания взаимодействия.
 * Принимает как фронтендовый формат (type=call_outbound, result=answered, notes),
 * так и бэкендовый формат (type=CALL, direction=OUTBOUND, status=ANSWERED, comment).
 * Маппинг делается в InteractionsService.createInteraction().
 */
export class CreateInteractionDto {
  @ApiProperty({ example: 'debtor-uuid-here' })
  @IsString()
  debtorId: string;

  /**
   * Тип взаимодействия.
   * Фронтенд передаёт: call_outbound | call_inbound | sms | email | meeting | letter | whatsapp
   * Бэкенд ожидает в БД: CALL | SMS | EMAIL | MEET | SYSTEM
   */
  @ApiProperty({
    example: 'call_outbound',
    description: 'Тип: call_outbound, call_inbound, sms, email, meeting, letter, whatsapp — или CALL, SMS, EMAIL, MEET, SYSTEM',
  })
  @IsString()
  type: string;

  /**
   * Направление — используется только при бэкендовом формате.
   * При фронтендовом формате вычисляется из type автоматически.
   */
  @ApiProperty({ example: 'OUTBOUND', required: false })
  @IsString()
  @IsOptional()
  direction?: string;

  /**
   * Статус взаимодействия (бэкендовый формат).
   * ANSWERED | NO_ANSWER | BUSY | FAILED | OTHER | SYSTEM
   */
  @ApiProperty({ example: 'ANSWERED', required: false })
  @IsString()
  @IsOptional()
  status?: string;

  /**
   * Результат взаимодействия (фронтендовый формат).
   * no_answer | answered | promised_to_pay | refused | wrong_number | busy | other | ...
   */
  @ApiProperty({ example: 'answered', required: false })
  @IsString()
  @IsOptional()
  result?: string;

  /**
   * Примечание (фронтендовый формат).
   */
  @ApiProperty({ example: 'Должник обещал оплатить до 15 числа', required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  /**
   * Комментарий (бэкендовый / системный формат).
   */
  @ApiProperty({ example: 'Комментарий оператора', required: false })
  @IsString()
  @IsOptional()
  comment?: string;
}
