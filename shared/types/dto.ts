/**
 * shared/types/dto.ts
 *
 * Общие DTO-интерфейсы, используемые всеми микросервисами.
 */

// ─── ПАГИНАЦИЯ ────────────────────────────────────────────────────────────────

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// ─── СТАНДАРТНЫЙ ОТВЕТ ────────────────────────────────────────────────────────

export interface SuccessResponse<T = void> {
  success: true;
  data?: T;
  message?: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
  path?: string;
}

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────

export interface HealthResponse {
  status: 'ok' | 'error';
  service: string;
  version: string;
  timestamp: string;
  uptime: number;
  dependencies?: {
    database: 'ok' | 'error';
    redis?: 'ok' | 'error';
    nats?: 'ok' | 'error';
  };
}

// ─── РОЛИ ─────────────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'MANAGER' | 'COLLECTOR' | 'VIEWER';

// ─── JWT PAYLOAD ──────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string;      // userId
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

// ─── БАЗОВЫЕ ТИПЫ ─────────────────────────────────────────────────────────────

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}
