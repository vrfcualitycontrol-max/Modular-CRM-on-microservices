import { IsString, IsOptional, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateContractDto {
  @ApiProperty({ example: 120000.0, required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  remainingAmount?: number;

  @ApiProperty({ example: 'collector-uuid-here', required: false })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @ApiProperty({ example: 'ACTIVE', required: false })
  @IsString()
  @IsOptional()
  status?: string;
}
