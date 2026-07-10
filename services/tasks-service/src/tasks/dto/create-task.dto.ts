import { IsNotEmpty, IsString, IsOptional, IsIn, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTaskDto {
  @ApiProperty({ example: 'Позвонить должнику' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Уточнить дату оплаты долга по договору', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'CALL', required: false })
  @IsString()
  @IsOptional()
  type?: string;

  @ApiProperty({ example: 'creator-uuid-here', required: false })
  @IsString()
  @IsOptional()
  createdById?: string;

  @ApiProperty({ example: 'MEDIUM', required: false })
  @IsString()
  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH'])
  priority?: string;

  @ApiProperty({ example: '2026-06-10T12:00:00.000Z', required: false })
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @ApiProperty({ example: 'collector-uuid-here', required: false })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @ApiProperty({ example: 'debtor-uuid-here', required: false })
  @IsString()
  @IsOptional()
  debtorId?: string;

  @ApiProperty({ example: 'contract-uuid-here', required: false })
  @IsString()
  @IsOptional()
  contractId?: string;

  @ApiProperty({ example: 'PENDING', required: false })
  @IsString()
  @IsOptional()
  @IsIn(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'])
  status?: string;
}
