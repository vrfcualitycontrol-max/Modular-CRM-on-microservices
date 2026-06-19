import { IsNotEmpty, IsString, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateScriptDto {
  @ApiProperty({ example: 'Первый контакт' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Приветствие. Представление компании...' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: 'FIRST_CONTACT' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
