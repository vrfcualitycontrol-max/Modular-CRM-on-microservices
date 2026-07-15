import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        delete: jest.fn(),
        findUnique: jest.fn(),
        deleteMany: jest.fn(),
      },
      $transaction: jest.fn((promises) => Promise.all(promises)),
    };

    const mockJwt = {
      sign: jest.fn(),
      verify: jest.fn(),
    };

    const mockConfig = {
      get: jest.fn((key) => {
        if (key === 'NODE_ENV') return 'development';
        if (key === 'JWT_EXPIRES_IN') return '15m';
        if (key === 'JWT_REFRESH_EXPIRES_IN') return '7d';
        return undefined;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get(PrismaService);
    jwtService = module.get(JwtService);
    configService = module.get(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return user object without password hash if validation succeeds', async () => {
      const plainPassword = 'Password123!';
      const passwordHash = await bcrypt.hash(plainPassword, 1);
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        passwordHash,
        firstName: 'Test',
        lastName: 'User',
        role: 'COLLECTOR' as any,
        isActive: true,
      };

      prisma.user.findUnique.mockResolvedValue(user as any);

      const result = await service.validateUser(user.email, plainPassword);
      expect(result).toBeDefined();
      expect(result.email).toBe(user.email);
      expect(result.passwordHash).toBeUndefined();
    });

    it('should return null if password compare fails', async () => {
      const passwordHash = await bcrypt.hash('CorrectPassword', 1);
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        passwordHash,
        isActive: true,
      };

      prisma.user.findUnique.mockResolvedValue(user as any);

      const result = await service.validateUser(user.email, 'WrongPassword');
      expect(result).toBeNull();
    });

    it('should return null if user is not active', async () => {
      const plainPassword = 'Password123!';
      const passwordHash = await bcrypt.hash(plainPassword, 1);
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        passwordHash,
        isActive: false,
      };

      prisma.user.findUnique.mockResolvedValue(user as any);

      const result = await service.validateUser(user.email, plainPassword);
      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('should sign tokens and save refresh token to database', async () => {
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        role: 'COLLECTOR',
        firstName: 'Test',
        lastName: 'User',
      };

      jwtService.sign
        .mockReturnValueOnce('mockAccessToken')
        .mockReturnValueOnce('mockRefreshToken');

      const result = await service.login(user);

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(prisma.refreshToken.create).toHaveBeenCalled();
      expect(result.accessToken).toBe('mockAccessToken');
      expect(result.refreshToken).toBe('mockRefreshToken');
      expect(result.user.id).toBe(user.id);
    });
  });

  describe('logout', () => {
    it('should call refreshToken.delete and ignore errors', async () => {
      prisma.refreshToken.delete.mockResolvedValue({} as any);

      await service.logout('someToken');

      expect(prisma.refreshToken.delete).toHaveBeenCalledWith({
        where: { token: 'someToken' },
      });
    });
  });

  describe('register', () => {
    it('should hash password and create a new user', async () => {
      const registerDto = {
        email: 'new@crm.local',
        password: 'NewPassword1!',
        firstName: 'New',
        lastName: 'User',
        role: 'COLLECTOR' as any,
      };

      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'usr-new',
        email: registerDto.email,
        passwordHash: 'hashed_password',
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        role: registerDto.role,
        isActive: true,
      } as any);

      const result = await service.register(registerDto);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: registerDto.email } });
      expect(prisma.user.create).toHaveBeenCalled();
      expect(result.email).toBe(registerDto.email);
    });

    it('should throw ConflictException if user email already exists', async () => {
      const registerDto = {
        email: 'new@crm.local',
        password: 'NewPassword1!',
        firstName: 'New',
        lastName: 'User',
        role: 'COLLECTOR' as any,
      };

      prisma.user.findUnique.mockResolvedValue({ id: 'usr-existing' } as any);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('forgotPassword', () => {
    it('should send reset password email if user exists and is active', async () => {
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        isActive: true,
      };
      prisma.user.findUnique.mockResolvedValue(user);
      jwtService.sign.mockReturnValue('mockResetToken');

      const result = await service.forgotPassword('test@crm.local');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'test@crm.local' } });
      expect(jwtService.sign).toHaveBeenCalled();
      expect(result.message).toBe('Инструкции отправлены на email');
    });

    it('should return safe message if user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await service.forgotPassword('nonexistent@crm.local');

      expect(result.message).toContain('Если email зарегистрирован');
    });
  });

  describe('resetPassword', () => {
    it('should reset password with valid token', async () => {
      const user = {
        id: 'usr-1',
        email: 'test@crm.local',
        isActive: true,
      };
      jwtService.verify.mockReturnValue({ sub: 'usr-1', purpose: 'password_reset' });
      prisma.user.findUnique.mockResolvedValue(user);
      prisma.user.update.mockResolvedValue({ ...user, passwordHash: 'new_hash' });

      const result = await service.resetPassword('valid_token', 'NewPassword123!');

      expect(jwtService.verify).toHaveBeenCalledWith('valid_token');
      expect(prisma.user.update).toHaveBeenCalled();
      expect(result.message).toBe('Пароль успешно изменен');
    });
  });
});
