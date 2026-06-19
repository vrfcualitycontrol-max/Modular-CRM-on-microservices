import { IsString, IsOptional, IsEmail, IsDateString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateDebtorDto {
  @ApiProperty({ example: 'Иван', required: false })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  firstName?: string;

  @ApiProperty({ example: 'Иванов', required: false })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ example: 'Иванович', required: false })
  @IsString()
  @IsOptional()
  middleName?: string;

  @ApiProperty({ example: '+79998887766', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'debtor@example.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '1234', required: false })
  @IsString()
  @IsOptional()
  passportSeries?: string;

  @ApiProperty({ example: '567890', required: false })
  @IsString()
  @IsOptional()
  passportNumber?: string;

  @ApiProperty({ example: '1985-05-15', required: false })
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiProperty({ example: 'г. Москва, ул. Ленина, д. 1, кв. 5', required: false })
  @IsString()
  @IsOptional()
  registrationAddress?: string;

  @ApiProperty({ example: 'г. Москва, ул. Ленина, д. 1, кв. 5', required: false })
  @IsString()
  @IsOptional()
  actualAddress?: string;
}
