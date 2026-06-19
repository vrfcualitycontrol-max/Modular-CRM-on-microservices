import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MoveContractDto {
  @ApiProperty({ example: 'contract-uuid-here' })
  @IsString()
  @IsNotEmpty()
  contractId: string;

  @ApiProperty({ example: 'stage-uuid-here' })
  @IsString()
  @IsNotEmpty()
  targetStageId: string;
}
