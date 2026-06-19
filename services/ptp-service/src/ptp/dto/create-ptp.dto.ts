import { IsNotEmpty, IsString, IsNumber, IsDateString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePtpDto {
  @ApiProperty({ example: 'debtor-uuid-here' })
  @IsString()
  @IsNotEmpty()
  debtorId: string;

  @ApiProperty({ example: 'contract-uuid-here' })
  @IsString()
  @IsNotEmpty()
  contractId: string;

  @ApiProperty({ example: 50000 })
  @IsNumber()
  @Min(0)
  promisedAmount: number;

  @ApiProperty({ example: '2026-06-15T00:00:00.000Z' })
  @IsDateString()
  @IsNotEmpty()
  promisedDate: string;
}
