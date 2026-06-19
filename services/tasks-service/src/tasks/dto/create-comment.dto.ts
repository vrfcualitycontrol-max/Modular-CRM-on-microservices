import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommentDto {
  @ApiProperty({ example: 'Должник обещал перезвонить завтра в 15:00' })
  @IsString()
  @IsNotEmpty()
  content: string;
}
