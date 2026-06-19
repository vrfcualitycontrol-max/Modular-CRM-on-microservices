import { IsNotEmpty, IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateContractDto {
  @ApiProperty({ example: 'ДОГ-12345' })
  @IsString()
  @IsNotEmpty()
  contractNumber: string;

  @ApiProperty({ example: 'debtor-uuid-here' })
  @IsString()
  @IsNotEmpty()
  debtorId: string;

  @ApiProperty({ example: 150000.5 })
  @IsNumber()
  @Min(0)
  totalAmount: number;

  @ApiProperty({ example: 'RUB', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ example: 'collector-uuid-here', required: false })
  @IsString()
  @IsOptional()
  assignedToId?: string;
}
