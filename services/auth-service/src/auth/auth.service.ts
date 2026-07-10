import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  private transporter: nodemailer.Transporter;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    // Настройка nodemailer (в dev-режиме используем заглушку, которая выводит письма в консоль)
    const isDev = this.configService.get<string>('NODE_ENV') !== 'production';
    if (isDev) {
      this.transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'windows',
        buffer: true,
      });
    } else {
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST'),
        port: parseInt(this.configService.get<string>('SMTP_PORT') || '587'),
        secure: false,
        auth: {
          user: this.configService.get<string>('SMTP_USER'),
          pass: this.configService.get<string>('SMTP_PASS'),
        },
      });
    }
  }

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && user.isActive && (await bcrypt.compare(pass, user.passwordHash))) {
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
    });

    const refreshTokenString = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    });

    // Сохранение refresh токена в БД
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenString,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenString,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async logout(token: string) {
    try {
      await this.prisma.refreshToken.delete({
        where: { token },
      });
    } catch (e) {
      // Игнорируем ошибку, если токен не найден
    }
  }

  async refresh(token: string) {
    try {
      const payload = this.jwtService.verify(token);

      const savedToken = await this.prisma.refreshToken.findUnique({
        where: { token },
        include: { user: true },
      });

      if (!savedToken || savedToken.expiresAt < new Date() || !savedToken.user.isActive) {
        throw new UnauthorizedException('Невалидный или просроченный токен обновления');
      }

      // Удаляем старый токен (ротация)
      await this.prisma.refreshToken.delete({ where: { id: savedToken.id } });

      // Генерируем новую пару токенов
      return this.login(savedToken.user);
    } catch (err) {
      throw new UnauthorizedException('Невалидный токен обновления');
    }
  }

  async register(registerDto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existing) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        passwordHash,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        role: registerDto.role,
      },
    });

    const { passwordHash: _, ...result } = user;
    return result;
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      // Для безопасности не выдаем, существует ли email
      return {
        message: 'Если email зарегистрирован в системе, ссылка для сброса пароля будет отправлена',
      };
    }

    // Временный токен сброса пароля на 1 час
    const resetToken = this.jwtService.sign(
      { sub: user.id, purpose: 'password_reset' },
      { expiresIn: '1h' },
    );

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:8080';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@crm.local',
      to: user.email,
      subject: 'Сброс пароля в CRM',
      html: `<p>Для сброса пароля перейдите по ссылке:</p><a href="${resetLink}">${resetLink}</a>`,
    };

    const info = await this.transporter.sendMail(mailOptions);

    // Если dev, выводим письмо в лог консоли
    if (this.configService.get<string>('NODE_ENV') !== 'production' && 'message' in info) {
      console.log('--- SENT MAIL MOCK ---');
      console.log(info.message.toString());
      console.log('----------------------');
    }

    return { message: 'Инструкции отправлены на email' };
  }

  async resetPassword(token: string, newPass: string) {
    try {
      const payload = this.jwtService.verify(token);
      if (payload.purpose !== 'password_reset') {
        throw new BadRequestException('Неверное назначение токена');
      }

      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user || !user.isActive) {
        throw new BadRequestException('Пользователь не найден или заблокирован');
      }

      const passwordHash = await bcrypt.hash(newPass, 10);

      // Обновляем пароль и инвалидируем все сессии (удаляем все refresh токены)
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: user.id },
          data: { passwordHash },
        }),
        this.prisma.refreshToken.deleteMany({
          where: { userId: user.id },
        }),
      ]);

      return { message: 'Пароль успешно изменен' };
    } catch (err) {
      throw new BadRequestException('Неверный или просроченный токен сброса пароля');
    }
  }

  async updateProfile(userId: string, updateProfileDto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateProfileDto,
    });

    const { passwordHash, ...result } = user;
    return result;
  }

  async changePassword(userId: string, dto: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Пользователь не найден');
    }

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) {
      throw new BadRequestException('Неверный текущий пароль');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { success: true, message: 'Пароль успешно изменен' };
  }

  async findUserById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new UnauthorizedException('Пользователь не найден');
    }
    return user;
  }
}
