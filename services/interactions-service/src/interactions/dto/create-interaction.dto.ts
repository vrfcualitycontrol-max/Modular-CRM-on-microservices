import { IsNotEmpty, IsString, IsIn, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInteractionDto {
  @ApiProperty({ example: 'debtor-uuid-here' })
  @IsString()
  @IsNotEmpty()
  debtorId: string;

  @ApiProperty({ example: 'CALL' })
  @IsString()
  @IsNotEmpty()
  @IsIn(['CALL', 'SMS', 'EMAIL', 'MEET', 'SYSTEM'])
  type: string;

  @ApiProperty({ example: 'OUTBOUND' })
  @IsString()
  @IsNotEmpty()
  @IsIn(['INBOUND', 'OUTBOUND', 'SYSTEM'])
  direction: string;

  @ApiProperty({ example: 'ANSWERED' })
  @IsString()
  @IsNotEmpty()
  @IsIn(['ANSWERED', 'NO_ANSWER', 'BUSY', 'FAILED', 'SYSTEM'])
  status: string;

  @ApiProperty({ example: 'Разговор о выплате долга', required: false })
  @IsString()
  @IsOptional()
  comment?: string;
}
