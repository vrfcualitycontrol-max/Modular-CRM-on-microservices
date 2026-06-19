import { IsNotEmpty, IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty({ example: 'contract-uuid-here' })
  @IsString()
  @IsNotEmpty()
  contractId: string;

  @ApiProperty({ example: 'ptp-uuid-here', required: false })
  @IsString()
  @IsOptional()
  ptpId?: string;

  @ApiProperty({ example: 15000 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: '2026-06-04T12:00:00.000Z', required: false })
  @IsDateString()
  @IsOptional()
  paymentDate?: string;

  @ApiProperty({ example: 'BANK', required: false })
  @IsString()
  @IsOptional()
  paymentSource?: string;

  @ApiProperty({ example: 'TX-998877', required: false })
  @IsString()
  @IsOptional()
  externalId?: string;
}
