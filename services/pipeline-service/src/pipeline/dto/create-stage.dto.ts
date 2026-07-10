import { IsNotEmpty, IsString, IsInt, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateStageDto {
  @ApiProperty({ example: 'New' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Новые договоры', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '#3b82f6', required: false })
  @IsString()
  @IsOptional()
  color?: string;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  order: number;
}
