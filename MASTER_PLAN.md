# 🏗️ MASTER PLAN v2.0 — Soft Collection CRM (Микросервисная Архитектура)

> **Источник**: [ТЗ для модульного CRM для SC.md](./ТЗ%20для%20модульного%20CRM%20для%20SC.md)
> **Версия**: 2.0 | **Дата**: 30.05.2026
> **Статус**: На утверждении

---

## Оглавление

1. [Сравнение с первичным ТЗ](#1-сравнение-с-первичным-тз)
2. [Микросервисная архитектура](#2-микросервисная-архитектура)
3. [Контейнеризация и Docker Compose](#3-контейнеризация-и-docker-compose)
4. [Структура репозитория](#4-структура-репозитория)
5. [Фаза 0 — Инфраструктура](#фаза-0--инфраструктура-и-скелет)
6. [Фаза 1 — Ядро (Auth, Gateway, Users)](#фаза-1--ядро-auth-gateway-users)
7. [Фаза 2 — Основной бизнес-домен](#фаза-2--основной-бизнес-домен)
8. [Фаза 3 — Операционные модули](#фаза-3--операционные-модули)
9. [Фаза 4 — Аналитика и уведомления](#фаза-4--аналитика-и-уведомления)
10. [Фаза 5 — Фронтенд](#фаза-5--фронтенд)
11. [Фаза 6 — Тестирование](#фаза-6--тестирование)
12. [Фаза 7 — Деплой на VPS](#фаза-7--деплой-на-vps)
13. [Финальный чеклист](#финальный-чеклист)

---

# 1. Сравнение с первичным ТЗ

## Что ТЗ требует, но отсутствует в текущем проекте

| # | Требование ТЗ | Раздел ТЗ | Статус в проекте | Статус в плане v2 |
|---|---|---|---|---|
| 1 | Микросервисная архитектура | §2.1 | ❌ Монолитный SPA | ✅ Полный редизайн |
| 2 | NestJS модули как отдельные сервисы | §3.1 | ❌ Один Express | ✅ 7 сервисов |
| 3 | PostgreSQL + Prisma ORM | §3.3 | ❌ Нет БД | ✅ Per-service DB schemas |
| 4 | Redis (cache, queues) | §3.3 | ❌ Нет | ✅ Добавлен |
| 5 | Next.js 14 (App Router) | §3.2 | ❌ Vite + React | ⚠️ Остаётся Vite+React* |
| 6 | shadcn/ui компоненты | §3.2 | ❌ Нет | ✅ Добавлен |
| 7 | TanStack Query | §3.2 | ❌ Нет | ✅ Добавлен |
| 8 | React Hook Form + Zod | §3.2 | ❌ Нет | ✅ Добавлен |
| 9 | 8 функциональных модулей | §4 | ❌ Только мок-данные | ✅ Все 8 модулей |
| 10 | TaskComment сущность | §4.4 | ❌ Нет | ✅ Добавлено |
| 11 | Script сущность (шаблоны разговоров) | §4.5 | ❌ Нет | ✅ Добавлено |
| 12 | Notification + NotificationSettings | §4.8 | ❌ Нет | ✅ Добавлено |
| 13 | forgot-password / reset-password | §4.1 | ❌ Нет | ✅ Добавлено |
| 14 | 2FA (TOTP) — опционально | §4.1 | ❌ Нет | ⏸️ Post-MVP |
| 15 | Импорт CSV/Excel (10,000 записей < 30с) | §9 | ❌ Нет | ✅ Через BullMQ |
| 16 | Docker + Docker Compose | §3.4 | ❌ Нет | ✅ Полная контейнеризация |
| 17 | CI/CD GitHub Actions | §3.4 | ❌ Нет | ✅ Добавлено |
| 18 | Swagger/OpenAPI | §3.1 | ❌ Нет | ✅ Per-service Swagger |
| 19 | ESLint + Prettier + Husky | §3.5 | ❌ Нет (заявлено, но отсутствует) | ✅ Добавлено |
| 20 | Тесты Jest/Vitest > 70% | §11 | ❌ Нет тестов | ✅ Добавлено |
| 21 | Responsive Design (mobile breakpoints) | §6.3 | ❌ Частично | ✅ Полная адаптация |
| 22 | RBAC с гранулярными permissions | §7.3 | ❌ Нет | ✅ Добавлено |

> *\* **Решение по Next.js vs Vite+React**: ТЗ указывает Next.js 14, но в микросервисной архитектуре с отдельным API Gateway фронтенд может быть чистым SPA. Vite+React остаётся для простоты, с добавлением shadcn/ui, TanStack Query и React Hook Form по ТЗ. Если заказчик настаивает на SSR — заменим на Next.js.*

---

# 2. Микросервисная архитектура

## 2.1 Принципы

Каждый микросервис:
- **Независимый процесс** в своём Docker-контейнере
- **Своя база данных** (shared PostgreSQL instance, но отдельные schemas)
- **Своя Prisma-модель** (только нужные таблицы)
- **Независимый деплой** — обновление одного сервиса не трогает другие
- **Изоляция сбоев** — падение одного сервиса не роняет систему
- **Масштабирование** — можно поднять N реплик нагруженного сервиса

## 2.2 Карта микросервисов

```
┌─────────────────────────────────────────────────────────────────────┐
│                         КЛИЕНТ (Browser)                           │
│                     React SPA (Vite + shadcn/ui)                   │
└─────────────────────────┬───────────────────────────────────────────┘
                          │ HTTP / WebSocket
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     API GATEWAY (Nginx)                             │
│   Роутинг → /api/auth/* → auth-service:3001                       │
│           → /api/users/* → users-service:3002                      │
│           → /api/debtors/*, /api/contracts/* → debtors-service:3003│
│           → /api/pipeline/* → pipeline-service:3004                │
│           → /api/tasks/* → tasks-service:3005                      │
│           → /api/interactions/*, /api/scripts/* → interactions-svc  │
│           → /api/ptp/*, /api/payments/* → ptp-service:3007         │
│           → /api/analytics/* → analytics-service:3008              │
│           → /api/notifications/* → notifications-service:3009      │
│   Rate Limiting, CORS, SSL Termination                             │
└────────────┬───────────────────────────────────┬────────────────────┘
             │                                   │
     ┌───────▼────────┐                 ┌────────▼────────┐
     │   REST API      │                 │   WebSocket     │
     │   (синхронно)   │                 │   (real-time)   │
     └───────┬────────┘                 └────────┬────────┘
             │                                   │
     ┌───────▼───────────────────────────────────▼────────────────┐
     │                    NATS Message Bus                         │
     │    Асинхронные события между сервисами:                    │
     │    • debtor.created, contract.updated                      │
     │    • ptp.broken → tasks-service создаёт задачу             │
     │    • payment.received → ptp-service обновляет PTP          │
     │    • pipeline.moved → interactions-service логирует         │
     │    • task.overdue → notifications-service уведомляет        │
     └───────┬───────────────────────────────────┬────────────────┘
             │                                   │
┌────────────▼────────────────────┐  ┌───────────▼───────────────────┐
│   PostgreSQL 16                 │  │   Redis 7                      │
│   ┌───────────────────────┐    │  │   • JWT blacklist              │
│   │ schema: auth          │    │  │   • Session cache              │
│   │ schema: users         │    │  │   • Rate limiting counters     │
│   │ schema: debtors       │    │  │   • BullMQ job queues          │
│   │ schema: pipeline      │    │  │     (import, export, cron)     │
│   │ schema: tasks         │    │  └────────────────────────────────┘
│   │ schema: interactions  │    │
│   │ schema: ptp           │    │
│   │ schema: analytics     │    │
│   │ schema: notifications │    │
│   └───────────────────────┘    │
└─────────────────────────────────┘
```

## 2.3 Таблица микросервисов

| Сервис | Порт | Ответственность | Таблицы (Prisma) | Событий публикует | Событий слушает |
|---|---|---|---|---|---|
| **api-gateway** | 80/443 | Роутинг, rate limit, CORS, SSL | — | — | — |
| **auth-service** | 3001 | Login, JWT, Refresh, RBAC, 2FA | users, refresh_tokens | `user.logged_in` | — |
| **users-service** | 3002 | Профили, управление пользователями | users | `user.updated` | — |
| **debtors-service** | 3003 | Должники, контракты, импорт, история | debtors, contracts, debtor_history | `debtor.created`, `contract.updated` | `payment.received` |
| **pipeline-service** | 3004 | Kanban-доска, этапы, перемещения | pipeline_stages, contract_pipelines | `pipeline.moved` | `contract.created` |
| **tasks-service** | 3005 | Задачи, напоминания, комментарии, крон | tasks, task_comments | `task.overdue`, `task.completed` | `ptp.broken`, `pipeline.moved` |
| **interactions-service** | 3006 | Логирование контактов, скрипты | interactions, scripts | `interaction.created` | `pipeline.moved` |
| **ptp-service** | 3007 | PTP, платежи, крон проверки PTP | ptps, payments | `ptp.broken`, `payment.received` | `ptp.broken` → tasks |
| **analytics-service** | 3008 | KPI, отчёты, Excel-экспорт | READ-ONLY доступ ко всем schemas | — | Все события (для агрегаций) |
| **notifications-service** | 3009 | In-app, email, WebSocket push | notifications, notification_settings | — | `task.overdue`, `ptp.broken`, `pipeline.moved` |

## 2.4 Межсервисная коммуникация

### Синхронная (HTTP)
- Клиент → API Gateway → конкретный сервис
- Сервис → сервис (только в исключительных случаях, через внутреннюю HTTP-сеть Docker)

### Асинхронная (NATS)
- **Event-driven**: сервис публикует событие → подписчики реагируют
- **Паттерн**: Publish/Subscribe через NATS JetStream

```typescript
// ptp-service публикует событие при нарушении PTP
await this.natsClient.emit('ptp.broken', {
  ptpId: ptp.id,
  contractId: ptp.contractId,
  debtorId: ptp.debtorId,
  collectorId: ptp.createdById,
  promisedAmount: ptp.promisedAmount,
  promisedDate: ptp.promisedDate,
});

// tasks-service подписан на 'ptp.broken' и автоматически создаёт задачу
@EventPattern('ptp.broken')
async handleBrokenPtp(data: PtpBrokenEvent) {
  await this.tasksService.create({
    title: `Перезвонить: нарушен PTP по договору`,
    assignedToId: data.collectorId,
    debtorId: data.debtorId,
    contractId: data.contractId,
    priority: 'HIGH',
    type: 'CALL',
    dueDate: new Date(),
  });
}
```

## 2.5 Преимущества данной архитектуры

| Требование | Как решается |
|---|---|
| **Масштабируемость** | `docker-compose up --scale tasks-service=3` — три реплики tasks-service за Nginx load balancer |
| **Изоляция сбоев** | Утечка памяти в interactions-service → только этот контейнер перезапускается (restart: unless-stopped). Остальные модули продолжают работать |
| **Независимые обновления** | Новая версия pipeline-service → `docker-compose up -d --build pipeline-service` без остановки остальных |
| **Независимая разработка** | Каждый сервис — отдельная папка с собственным package.json, Prisma schema, тестами |
| **Наблюдаемость** | Каждый сервис логирует в свой stdout → централизованный сбор через Docker logging driver |

---

# 3. Контейнеризация и Docker Compose

## 3.1 Схема контейнеров (Docker Desktop)

```
docker-compose.yml
│
├── postgres          (PostgreSQL 16 Alpine)        — порт 5432
├── redis             (Redis 7 Alpine)              — порт 6379
├── nats              (NATS 2.10 + JetStream)       — порт 4222, 8222 (monitor)
│
├── auth-service      (NestJS)                      — порт 3001
├── users-service     (NestJS)                      — порт 3002
├── debtors-service   (NestJS)                      — порт 3003
├── pipeline-service  (NestJS)                      — порт 3004
├── tasks-service     (NestJS)                      — порт 3005
├── interactions-svc  (NestJS)                      — порт 3006
├── ptp-service       (NestJS)                      — порт 3007
├── analytics-service (NestJS)                      — порт 3008
├── notifications-svc (NestJS)                      — порт 3009
│
├── frontend          (Vite React, dev-server)      — порт 5173
└── api-gateway       (Nginx)                       — порт 80
```

## 3.2 Docker Compose (Development)

```yaml
version: '3.8'

# ═══════════════════════════════════
# СЕТИ
# ═══════════════════════════════════
networks:
  crm-network:
    driver: bridge

# ═══════════════════════════════════
# ХРАНИЛИЩА
# ═══════════════════════════════════
volumes:
  pgdata:
  redisdata:

# ═══════════════════════════════════
# СЕРВИСЫ
# ═══════════════════════════════════
services:

  # ──── ИНФРАСТРУКТУРА ────

  postgres:
    image: postgres:16-alpine
    container_name: crm-postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: crm_user
      POSTGRES_PASSWORD: crm_password_dev
      POSTGRES_DB: soft_collection_crm
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./infra/init-schemas.sql:/docker-entrypoint-initdb.d/init-schemas.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U crm_user -d soft_collection_crm"]
      interval: 5s
      timeout: 5s
      retries: 5
    networks:
      - crm-network

  redis:
    image: redis:7-alpine
    container_name: crm-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5
    networks:
      - crm-network

  nats:
    image: nats:2.10-alpine
    container_name: crm-nats
    restart: unless-stopped
    ports:
      - "4222:4222"   # Client connections
      - "8222:8222"   # HTTP monitoring
    command: ["--jetstream", "--store_dir=/data", "-m", "8222"]
    volumes:
      - ./docker-data/nats:/data
    networks:
      - crm-network

  # ──── МИКРОСЕРВИСЫ ────

  auth-service:
    build:
      context: ./services/auth-service
      dockerfile: Dockerfile
    container_name: crm-auth
    restart: unless-stopped
    ports:
      - "3001:3001"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=auth
      - REDIS_URL=redis://redis:6379
      - NATS_URL=nats://nats:4222
      - JWT_SECRET=${JWT_SECRET}
      - JWT_EXPIRES_IN=15m
      - JWT_REFRESH_EXPIRES_IN=7d
      - PORT=3001
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  users-service:
    build:
      context: ./services/users-service
      dockerfile: Dockerfile
    container_name: crm-users
    restart: unless-stopped
    ports:
      - "3002:3002"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=users
      - NATS_URL=nats://nats:4222
      - PORT=3002
    depends_on:
      postgres:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  debtors-service:
    build:
      context: ./services/debtors-service
      dockerfile: Dockerfile
    container_name: crm-debtors
    restart: unless-stopped
    ports:
      - "3003:3003"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=debtors
      - REDIS_URL=redis://redis:6379
      - NATS_URL=nats://nats:4222
      - PORT=3003
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  pipeline-service:
    build:
      context: ./services/pipeline-service
      dockerfile: Dockerfile
    container_name: crm-pipeline
    restart: unless-stopped
    ports:
      - "3004:3004"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=pipeline
      - NATS_URL=nats://nats:4222
      - PORT=3004
    depends_on:
      postgres:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  tasks-service:
    build:
      context: ./services/tasks-service
      dockerfile: Dockerfile
    container_name: crm-tasks
    restart: unless-stopped
    ports:
      - "3005:3005"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=tasks
      - REDIS_URL=redis://redis:6379
      - NATS_URL=nats://nats:4222
      - PORT=3005
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  interactions-service:
    build:
      context: ./services/interactions-service
      dockerfile: Dockerfile
    container_name: crm-interactions
    restart: unless-stopped
    ports:
      - "3006:3006"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=interactions
      - NATS_URL=nats://nats:4222
      - PORT=3006
    depends_on:
      postgres:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  ptp-service:
    build:
      context: ./services/ptp-service
      dockerfile: Dockerfile
    container_name: crm-ptp
    restart: unless-stopped
    ports:
      - "3007:3007"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=ptp
      - REDIS_URL=redis://redis:6379
      - NATS_URL=nats://nats:4222
      - PORT=3007
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  analytics-service:
    build:
      context: ./services/analytics-service
      dockerfile: Dockerfile
    container_name: crm-analytics
    restart: unless-stopped
    ports:
      - "3008:3008"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm
      - NATS_URL=nats://nats:4222
      - PORT=3008
    depends_on:
      postgres:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  notifications-service:
    build:
      context: ./services/notifications-service
      dockerfile: Dockerfile
    container_name: crm-notifications
    restart: unless-stopped
    ports:
      - "3009:3009"
    environment:
      - DATABASE_URL=postgresql://crm_user:crm_password_dev@postgres:5432/soft_collection_crm?schema=notifications
      - REDIS_URL=redis://redis:6379
      - NATS_URL=nats://nats:4222
      - PORT=3009
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      nats:
        condition: service_started
    networks:
      - crm-network

  # ──── ФРОНТЕНД ────

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    container_name: crm-frontend
    restart: unless-stopped
    ports:
      - "5173:5173"
    volumes:
      - ./frontend/src:/app/src
      - ./frontend/public:/app/public
    networks:
      - crm-network

  # ──── API GATEWAY ────

  api-gateway:
    image: nginx:1.27-alpine
    container_name: crm-gateway
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./infra/nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./infra/nginx/conf.d:/etc/nginx/conf.d:ro
    depends_on:
      - auth-service
      - users-service
      - debtors-service
      - pipeline-service
      - tasks-service
      - interactions-service
      - ptp-service
      - analytics-service
      - notifications-service
      - frontend
    networks:
      - crm-network
```

## 3.3 SQL-скрипт инициализации schemas

**Файл: `infra/init-schemas.sql`**

```sql
-- Создание отдельных schemas для каждого микросервиса
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS users;
CREATE SCHEMA IF NOT EXISTS debtors;
CREATE SCHEMA IF NOT EXISTS pipeline;
CREATE SCHEMA IF NOT EXISTS tasks;
CREATE SCHEMA IF NOT EXISTS interactions;
CREATE SCHEMA IF NOT EXISTS ptp;
CREATE SCHEMA IF NOT EXISTS analytics;
CREATE SCHEMA IF NOT EXISTS notifications;

-- Выдача прав
GRANT ALL ON SCHEMA auth, users, debtors, pipeline, tasks,
  interactions, ptp, analytics, notifications TO crm_user;
```

## 3.4 Nginx API Gateway

**Файл: `infra/nginx/conf.d/default.conf`**

```nginx
upstream auth_backend      { server auth-service:3001; }
upstream users_backend     { server users-service:3002; }
upstream debtors_backend   { server debtors-service:3003; }
upstream pipeline_backend  { server pipeline-service:3004; }
upstream tasks_backend     { server tasks-service:3005; }
upstream interactions_backend { server interactions-service:3006; }
upstream ptp_backend       { server ptp-service:3007; }
upstream analytics_backend { server analytics-service:3008; }
upstream notifications_backend { server notifications-service:3009; }
upstream frontend_dev      { server frontend:5173; }

server {
    listen 80;
    server_name localhost;

    # Rate limiting zone
    limit_req_zone $binary_remote_addr zone=api:10m rate=30r/s;
    limit_req_zone $binary_remote_addr zone=auth:10m rate=5r/s;

    # ── API Routes ──

    location /api/auth/ {
        limit_req zone=auth burst=10 nodelay;
        proxy_pass http://auth_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/users/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://users_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/debtors/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://debtors_backend/debtors/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/contracts/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://debtors_backend/contracts/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/pipeline/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://pipeline_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/tasks/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://tasks_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/interactions/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://interactions_backend/interactions/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/scripts/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://interactions_backend/scripts/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/ptp/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://ptp_backend/ptp/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/payments/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://ptp_backend/payments/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/analytics/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://analytics_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    location /api/notifications/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://notifications_backend/;
        include /etc/nginx/conf.d/proxy_params.conf;
    }

    # ── WebSocket (notifications) ──

    location /ws/ {
        proxy_pass http://notifications_backend/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # ── Frontend SPA ──

    location / {
        proxy_pass http://frontend_dev;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # ── Gzip ──

    gzip on;
    gzip_types text/plain text/css application/json application/javascript;
    gzip_min_length 1000;
}
```

**Файл: `infra/nginx/conf.d/proxy_params.conf`**

```nginx
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_connect_timeout 10s;
proxy_read_timeout 30s;
```

---

# 4. Структура репозитория

```
soft-collection-crm/
│
├── services/                          # ← Все микросервисы
│   ├── auth-service/                  #    Каждый сервис — независимый NestJS-проект
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── auth/                  #    controller, service, dto, strategies, guards
│   │   │   ├── prisma/                #    PrismaService, PrismaModule
│   │   │   └── common/               #    decorators, guards, interceptors
│   │   ├── prisma/
│   │   │   ├── schema.prisma          #    Только User + RefreshToken
│   │   │   └── seed.ts
│   │   ├── test/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── users-service/                 #    Аналогичная структура
│   ├── debtors-service/               #    Debtor + Contract + DebtorHistory
│   ├── pipeline-service/              #    PipelineStage + ContractPipeline
│   ├── tasks-service/                 #    Task + TaskComment
│   ├── interactions-service/          #    Interaction + Script
│   ├── ptp-service/                   #    PTP + Payment + CronService
│   ├── analytics-service/             #    READ-ONLY агрегации
│   └── notifications-service/         #    Notification + NotificationSettings + WebSocket
│
├── frontend/                          # ← React SPA
│   ├── src/
│   │   ├── components/                #    common/, layout/, domain-specific/
│   │   ├── pages/                     #    LoginPage, DashboardPage, etc.
│   │   ├── services/                  #    API-клиенты (axios)
│   │   ├── store/                     #    Zustand stores
│   │   ├── hooks/                     #    useAuth, useDebounce, useMediaQuery
│   │   ├── types/                     #    TypeScript типы
│   │   ├── constants/                 #    enums, routes, roles
│   │   ├── lib/                       #    shadcn/ui utilities
│   │   └── utils/                     #    formatters, validators
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   └── tsconfig.json
│
├── infra/                             # ← Инфраструктурные конфиги
│   ├── nginx/
│   │   ├── nginx.conf
│   │   └── conf.d/
│   │       ├── default.conf
│   │       └── proxy_params.conf
│   ├── init-schemas.sql
│   └── backup/
│       └── backup.sh                  #    pg_dump скрипт
│
├── shared/                            # ← Общие типы и утилиты
│   ├── types/                         #    Общие интерфейсы событий NATS
│   │   ├── events.ts
│   │   └── dto.ts
│   └── package.json
│
├── .github/
│   └── workflows/
│       ├── ci.yml                     #    Lint + Test + Build
│       └── deploy.yml                 #    Deploy to VPS
│
├── docker-compose.yml                 #    Development
├── docker-compose.prod.yml            #    Production
├── .env.example
├── .eslintrc.cjs
├── .prettierrc
├── .gitignore
├── MASTER_PLAN.md                     #    ← Этот документ
├── README.md
└── ТЗ для модульного CRM для SC.md   #    Первичное ТЗ
```

---

# 5. Шаблон микросервиса

Каждый сервис создаётся по единому шаблону. Ниже — универсальная инструкция.

## 5.1 Создание сервиса

```bash
# Из корня проекта
mkdir -p services/<service-name>
cd services/<service-name>

# Инициализация NestJS
npx -y @nestjs/cli@latest new . --package-manager npm --skip-git --strict

# Общие зависимости для КАЖДОГО сервиса
npm install @nestjs/config @nestjs/microservices @nestjs/swagger
npm install @prisma/client class-validator class-transformer helmet zod nats
npm install -D prisma

# Специфичные зависимости (добавлять по необходимости):
# Auth: @nestjs/passport @nestjs/jwt passport passport-jwt passport-local bcryptjs cookie-parser
# Tasks/PTP: @nestjs/schedule @nestjs/bullmq bullmq
# Notifications: @nestjs/websockets @nestjs/platform-socket.io
# Analytics: exceljs
# Debtors: xlsx multer
```

## 5.2 Dockerfile (единый для всех сервисов)

```dockerfile
# ── Build stage ──
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

# ── Production stage ──
FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma

ENV NODE_ENV=production
EXPOSE ${PORT:-3000}

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
```

## 5.3 Dockerfile.dev (для hot-reload в development)

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
CMD ["npm", "run", "start:dev"]
```

## 5.4 Подключение NATS в каждом сервисе

**`app.module.ts`** (пример для tasks-service):

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PrismaModule } from './prisma/prisma.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ClientsModule.register([{
      name: 'NATS_SERVICE',
      transport: Transport.NATS,
      options: {
        servers: [process.env.NATS_URL || 'nats://localhost:4222'],
      },
    }]),
    PrismaModule,
    TasksModule,
  ],
})
export class AppModule {}
```

**`main.ts`** (гибридный — HTTP + NATS):

```typescript
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Гибридный режим: HTTP + NATS microservice
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [process.env.NATS_URL || 'nats://localhost:4222'],
    },
  });

  app.use(helmet());
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Swagger (только в dev)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Tasks Service API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }

  await app.startAllMicroservices();
  await app.listen(process.env.PORT || 3005);
  console.log(`Tasks Service running on port ${process.env.PORT || 3005}`);
}
bootstrap();
```

## 5.5 JWT-валидация в каждом сервисе (кроме auth)

Каждый сервис валидирует JWT самостоятельно (без обращения к auth-service):

```typescript
// common/guards/jwt-auth.guard.ts
// Каждый сервис имеет копию JwtStrategy, которая верифицирует токен
// по общему JWT_SECRET. Это позволяет НЕ делать синхронный запрос к auth-service.
```

JWT_SECRET передаётся через environment variables из docker-compose.

---

# Фазы разработки

---

# Фаза 0 — Инфраструктура и скелет

**Оценка**: 1-2 дня | **Зависимости**: нет

## Задачи

### ✅ 0.1 Создать структуру репозитория — **ВЫПОЛНЕНО** (30.05.2026)

**Что сделано:**
1. ✅ Удалены файлы прототипа: `server.ts`, `metadata.json`, `assets/`, корневые `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json`, `src/`
2. ✅ Перенесено: `src/` → `frontend/src/`, `index.html` → `frontend/index.html`
3. ✅ Созданы директории: `services/`, `infra/nginx/conf.d/`, `infra/backup/`, `shared/types/`, `frontend/`, `.github/workflows/`
4. ✅ Обновлён `.gitignore` (покрывает `docker-data/`, `**/node_modules/`, `**/dist/`, `.env`)
5. ✅ Созданы дополнительно: `docker-compose.yml`, `.prettierrc`, `infra/init-schemas.sql`, `infra/init-analytics-ro.sql`, `infra/nginx/nginx.conf`, `infra/nginx/conf.d/default.conf`, `infra/nginx/conf.d/proxy_params.conf`, `infra/backup/backup.sh`, `shared/types/events.ts`, `shared/types/dto.ts`, `shared/types/index.ts`, `shared/package.json`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/tsconfig.node.json`, `frontend/Dockerfile`, `frontend/Dockerfile.dev`, `frontend/nginx-spa.conf`, `.github/workflows/ci.yml`

**Итоговая корневая структура:**
```
soft-collection-crm/
├── .github/workflows/ci.yml      ✅
├── frontend/                      ✅ (перенесён SPA)
├── infra/                         ✅ (nginx + sql + backup)
├── services/                      ✅ (пусто — заполняется в фазе 0.3)
├── shared/types/                  ✅ (events.ts, dto.ts)
├── .env.example                   ✅
├── .gitignore                     ✅
├── .prettierrc                    ✅
└── docker-compose.yml             ✅
```

### ✅ 0.2 Docker Compose — **ВЫПОЛНЕНО** (30.05.2026)

**Что сделано:**
1. ✅ `docker-compose.yml` создан (13 сервисов: 3 инфра + 9 микросервисов + frontend + gateway)
2. ✅ `infra/init-schemas.sql` создан и работает (9 PostgreSQL schemas)
3. ✅ `infra/nginx/` конфиги созданы (`nginx.conf`, `default.conf`, `proxy_params.conf`)
4. ✅ Порт-конфликты разрешены (другой проект занял 5432 и 80):
   - PostgreSQL: `5433:5432` (внутри сети сервисы всё равно видят `:5432`)
   - API Gateway: `8080:80`
5. ✅ Запуск инфраструктуры успешен, все 3 контейнера `healthy`:

```
NAME           IMAGE                STATUS
crm-postgres   postgres:16-alpine   Up (healthy) → 0.0.0.0:5433->5432
crm-redis      redis:7-alpine       Up (healthy) → 0.0.0.0:6379->6379
crm-nats       nats:2.10-alpine     Up (healthy) → 0.0.0.0:4222->4222, 8222->8222
```

6. ✅ Все 9 schemas созданы в PostgreSQL:
   `auth, users, debtors, pipeline, tasks, interactions, ptp, analytics, notifications`
7. ✅ Redis: `PING → PONG`
8. ✅ NATS: `GET /healthz → {"status":"ok"}`

### ✅ 0.3 Скелеты микросервисов — **ВЫПОЛНЕНО** (01.06.2026)

**Что сделано:**
1. ✅ Для каждого из 9 сервисов созданы скелеты проектов NestJS по единому шаблону с ConfigModule, PrismaModule и Swagger.
2. ✅ Написаны health-эндпоинты в каждом микросервисе с учетом префиксов путей в Nginx (для `debtors`, `interactions` и `ptp` контроллеры настроены на соответствующие префиксы).
3. ✅ Настроены `Dockerfile.dev` и `Dockerfile` с установкой OpenSSL для бесконфликтной генерации Prisma Client в Alpine-образах.
4. ✅ Исправлены peer dependencies в React SPA-фронтенде (удалены не существующие в npm зависимости `@radix-ui/react-badge` и `@radix-ui/react-sheet`).
5. ✅ Запущены все 14 контейнеров через `docker compose up -d`.
6. ✅ Проверена доступность всех health-эндпоинтов через API Gateway на порту 8080. Все эндпоинты возвращают `{ status: 'ok', service: '<name>' }`.

### ✅ 0.4 Линтинг и форматирование — ВЫПОЛНЕНО (02.06.2026)

**Что сделано:**
1. ✅ Создан корневой `.eslintrc.cjs` с общими правилами линтинга TypeScript и NestJS.
2. ✅ Создан корневой `.prettierrc` для форматирования кода по всему проекту.
3. ✅ Настроена динамическая конфигурация `.eslintrc.js` для всех 9 микросервисов, расширяющая корневой конфиг на хосте и корректно разрешающая зависимости в Docker.
4. ✅ Интегрирован Husky и `.lintstagedrc.json` для автоматического запуска Prettier и ESLint перед фиксацией изменений (`git commit`).
5. ✅ Верифицирована работоспособность линтера во всех контейнерах и исправлены скелетные ошибки форматирования.

### ✅ 0.5 Shared типы — ВЫПОЛНЕНО (02.06.2026)

**Что сделано:**
1. ✅ Создан модуль `shared/types/events.ts`, описывающий все типы событий для NATS Message Bus.
2. ✅ Создан модуль `shared/types/dto.ts`, содержащий общие DTO-интерфейсы (PaginationMeta, PaginatedResponse, SuccessResponse, ErrorResponse, HealthResponse, JwtPayload, UserRole, BaseEntity).
3. ✅ Настроена интеграция с общим модулем `@crm/shared` для всех 9 микросервисов:
   - В `tsconfig.json` каждого сервиса настроено сопоставление путей (`paths`), позволяющее импортировать типы через `@crm/shared`.
   - В `docker-compose.yml` настроено монтирование директории `./shared` в `/shared:ro` во все сервисные контейнеры.
   - В `nest-cli.json` каждого сервиса активирована сборка Webpack (`"webpack": true`) для автоматического бандлинга внешних зависимостей в единый файл `dist/main.js`.
4. ✅ Верифицирована компиляция (`nest build`) и линтинг всех сервисов с импортом общих типов.

### Критерии приёмки
- [x] `docker-compose up -d` поднимает все 13 контейнеров
- [x] `docker-compose ps` — все в статусе "Up" или "healthy"
- [x] `curl http://localhost/api/auth/health` → `{ "status": "ok" }`
- [x] Аналогично для всех остальных сервисов через gateway

---

# Фаза 1 — Ядро (Auth, Gateway, Users) — **ВЫПОЛНЕНО** (03.06.2026)

**Оценка**: 2-3 дня | **Зависимости**: Фаза 0

## Задачи

### 1.1 Auth Service (порт 3001)

**Prisma schema** (только auth-related таблицы):
- `User` (id, email, passwordHash, firstName, lastName, role, isActive, createdAt, updatedAt, lastLoginAt)
- `RefreshToken` (id, userId, token, expiresAt, createdAt)

**Эндпоинты** (из ТЗ §4.1):
- `POST /register` — регистрация (только Admin)
- `POST /login` — авторизация → accessToken + HttpOnly refresh cookie
- `POST /logout` — инвалидация refresh token
- `POST /refresh` — ротация токенов
- `POST /forgot-password` — отправка ссылки на email (nodemailer)
- `POST /reset-password` — сброс пароля по токену
- `GET /me` — профиль текущего пользователя
- `PATCH /profile` — обновление своего профиля

**Логика**: JWT access (15 мин) + Refresh token в HttpOnly cookie (7 дней)

**Seed**: 4 пользователя (admin, manager, collector1, collector2)

### 1.2 Users Service (порт 3002)

**Prisma schema**: READ на ту же таблицу `User` (или отдельная replicated view)

**Эндпоинты**:
- `GET /` — список пользователей (Admin, Manager)
- `GET /:id` — профиль
- `PATCH /:id` — обновление (Admin или сам)
- `PATCH /:id/deactivate` — деактивация (Admin)

### 1.3 JWT-валидация во всех сервисах

Создать в каждом сервисе `JwtStrategy` + `JwtAuthGuard` + `RolesGuard` + `@Roles()` декоратор.
Все проверяют JWT по общему `JWT_SECRET` из env — без обращения к auth-service.

### Критерии приёмки
- [x] `POST /api/auth/login` → accessToken + Set-Cookie refresh
- [x] `GET /api/auth/me` с Bearer → профиль
- [x] `GET /api/auth/me` без токена → 401
- [x] `POST /api/auth/register` от collector → 403
- [x] `GET /api/users/` от admin → список пользователей
- [x] Refresh token rotation работает

---

# Фаза 2 — Основной бизнес-домен — **ВЫПОЛНЕНО** (04.06.2026)

**Оценка**: 3-4 дня | **Зависимости**: Фаза 1

## Задачи

### 2.1 Debtors Service (порт 3003)

**Prisma schema**: `Debtor`, `Contract`, `DebtorHistory`

**Эндпоинты** (из ТЗ §4.2):
- `GET /debtors` — список с пагинацией, поиском, фильтрацией
- `POST /debtors` — создание
- `GET /debtors/:id` — детальная карточка
- `PATCH /debtors/:id` — обновление (+ запись в DebtorHistory)
- `DELETE /debtors/:id` — soft delete
- `POST /debtors/import` — импорт XLSX/CSV через BullMQ (фоновый job)
- `GET /debtors/:id/contracts` — контракты должника
- `GET /debtors/:id/history` — история изменений
- `GET /contracts` — список контрактов
- `POST /contracts` — создание
- `GET /contracts/:id` — детали
- `PATCH /contracts/:id` — обновление
- `PATCH /contracts/:id/status` — изменение статуса
- `GET /contracts/search` — поиск по номеру договора

**NATS события**: `debtor.created`, `debtor.updated`, `contract.created`, `contract.status_changed`
**NATS подписки**: `payment.received` → обновить `remainingAmount` контракта

### 2.2 Pipeline Service (порт 3004)

**Prisma schema**: `PipelineStage`, `ContractPipeline`

**Эндпоинты** (из ТЗ §4.3):
- `GET /stages` — список этапов
- `POST /stages` — создание нового этапа (Admin)
- `PATCH /stages/:id` — обновление этапа
- `GET /contracts` — контракты по этапам (для Kanban)
- `PATCH /move` — перемещение карточки (body: `{contractId, targetStageId}`)
- `GET /stats` — метрики по этапам

**NATS события**: `pipeline.moved`
**NATS подписки**: `contract.created` → автоматическое размещение на этап "New"

**Seed**: 8 стандартных этапов из ТЗ (New, Contacted, Negotiation, PTP, Payment Pending, Paid, Overdue, Escalated)

### Критерии приёмки
- [x] CRUD должников и контрактов работает через API
- [x] Поиск по ФИО возвращает результаты < 500ms
- [x] Импорт 10,000 записей CSV выполняется < 30 секунд (фоновый job)
- [x] Kanban GET /contracts возвращает карточки сгруппированные по этапам
- [x] Перемещение PATCH /move обновляет БД и отправляет NATS-событие
- [x] При создании контракта он автоматически попадает на этап "New"

---

# Фаза 3 — Операционные модули — **ВЫПОЛНЕНО** (04.06.2026)

**Оценка**: 3-4 дня | **Зависимости**: Фаза 2

## Задачи

### 3.1 Tasks Service (порт 3005)

**Prisma schema**: `Task`, `TaskComment`

**Эндпоинты** (из ТЗ §4.4):
- `GET /` — журнал задач (фильтры: assignedTo, status, priority, dueDate)
- `POST /` — создание
- `GET /:id` — детали задачи
- `PATCH /:id` — обновление
- `DELETE /:id` — удаление
- `PATCH /:id/complete` — завершение (устанавливает completedAt)
- `GET /calendar` — агрегация по дням (для календаря)
- `GET /my` — задачи текущего пользователя
- `POST /bulk-create` — массовое создание

**Cron** (BullMQ repeatable job): каждый час проверять просроченные задачи → emit `task.overdue`

**NATS подписки**:
- `ptp.broken` → создать задачу "Перезвонить по нарушенному PTP"
- `pipeline.moved` → создать задачу "Связаться с должником на новом этапе"

### 3.2 Interactions Service (порт 3006)

**Prisma schema**: `Interaction`, `Script`

**Эндпоинты** (из ТЗ §4.5):
- `GET /interactions` — список
- `POST /interactions` — создание записи о контакте
- `GET /interactions/:id` — детали
- `DELETE /interactions/:id` — удаление
- `GET /interactions/debtor/:debtorId` — лента по должнику
- `GET /scripts` — список скриптов
- `POST /scripts` — создание скрипта (Admin, Manager)
- `PATCH /scripts/:id` — обновление
- `DELETE /scripts/:id` — удаление

**NATS подписки**: `pipeline.moved` → автоматически логировать системное событие

### 3.3 PTP Service (порт 3007)

**Prisma schema**: `PTP`, `Payment`

**Эндпоинты** (из ТЗ §4.6):
- `GET /ptp` — список PTP
- `POST /ptp` — создание
- `GET /ptp/:id` — детали
- `PATCH /ptp/:id` — обновление
- `PATCH /ptp/:id/fulfill` — отметить исполненным (привязка к Payment)
- `PATCH /ptp/:id/broken` — отметить нарушенным
- `GET /ptp/upcoming` — PTP на ближайшие 7 дней
- `GET /ptp/debtor/:debtorId` — PTP по должнику
- `GET /payments` — список платежей
- `POST /payments` — регистрация платежа
- `POST /payments/import` — импорт банковской выписки

**Бизнес-логика при создании Payment** (в транзакции):
1. Создать Payment
2. Отправить NATS: `payment.received` → debtors-service обновит remainingAmount
3. Если привязан к PTP → обновить PTP status (FULFILLED/PARTIAL)

**Cron** (ежедневно в 00:05):
1. Найти PTP: status=PENDING, promisedDate < NOW()
2. Обновить status=BROKEN
3. Отправить NATS: `ptp.broken` → tasks-service создаст задачу, notifications-service уведомит

### Критерии приёмки
- [x] CRUD задач работает, фильтрация по статусу/дате/приоритету
- [x] При `ptp.broken` → автоматически создаётся задача в tasks-service
- [x] Платёж уменьшает remainingAmount контракта (через NATS → debtors-service)
- [x] Cron PTP корректно переводит просроченные PTP в BROKEN
- [x] Скрипты разговоров создаются и фильтруются по категории

---

# Фаза 4 — Аналитика и уведомления — **ВЫПОЛНЕНО** (04.06.2026)

**Оценка**: 2-3 дня | **Зависимости**: Фаза 2, Фаза 3

## Задачи

### 4.1 Analytics Service (порт 3008)

**Prisma schema**: READ-ONLY доступ ко всем schemas (analytics user в PostgreSQL)

**Эндпоинты** (из ТЗ §4.7):
- `GET /dashboard` — сводные KPI
- `GET /collection-rate?period=monthly` — временной ряд сборов
- `GET /ptp-fulfillment` — PTP Fulfillment Rate
- `GET /collector-activity` — активность коллекторов
- `GET /pipeline-conversion` — конверсия воронки
- `GET /overdue-aging` — бакеты старения (1-30, 31-90, 91-180, 180+)
- `POST /export` — Excel-экспорт (exceljs)

Использовать `prisma.$queryRaw` для сложных агрегаций.

### 4.2 Notifications Service (порт 3009)

**Prisma schema**: `Notification`, `NotificationSettings`

**Эндпоинты** (из ТЗ §4.8):
- `GET /` — список уведомлений
- `PATCH /:id/read` — отметить прочитанным
- `PATCH /read-all` — отметить все прочитанными
- `GET /unread-count` — количество непрочитанных
- `GET /settings` — настройки уведомлений
- `PATCH /settings` — обновление настроек

**WebSocket Gateway**: push уведомлений в реальном времени через Socket.IO

**NATS подписки**:
- `task.overdue` → создать уведомление + WebSocket push
- `ptp.broken` → создать уведомление + WebSocket push
- `pipeline.moved` → создать уведомление (если контракт назначен на коллектора)

### Критерии приёмки
- [x] KPI Dashboard возвращает корректные агрегации
- [x] Excel-файл генерируется и скачивается
- [x] WebSocket push работает при создании уведомления
- [x] Счётчик непрочитанных обновляется в реальном времени

---

# Фаза 5 — Фронтенд — **ВЫПОЛНЕНО** (17.06.2026)

> **✅ ВЫПОЛНЕНО** — 17.06.2026

**Оценка**: 4-5 дней | **Зависимости**: Фаза 1-4

### Что реализовано:
- ✅ Архив старого прототипа → `src/_legacy/`
- ✅ Design system: CSS-переменные (light/dark), Inter + JetBrains Mono
- ✅ Полный API-слой (`axios.ts`, хуки для всех сервисов)
- ✅ Zustand stores: `authStore`, `uiStore`, `notificationsStore`
- ✅ Хуки: `useWebSocket`, `useDebounce`, `useAuth`
- ✅ UI-компоненты: Button, Input, Card, Badge, Dialog, Select, Tabs, Avatar, DropdownMenu, Skeleton, Textarea, Table, Separator, Checkbox, Label
- ✅ Layout: AppShell (protected), Sidebar (collapsible, role-based), TopBar (dark mode, notifications, user menu), MobileNav (bottom nav)
- ✅ Все страницы из ТЗ реализованы и подключены к React Router v6
- ✅ Drag-and-drop Kanban Pipeline (`@hello-pangea/dnd`)
- ✅ Recharts для Dashboard и Analytics
- ✅ React Hook Form + Zod на всех формах
- ✅ Мобильная адаптация: card layout, bottom nav, responsive grid
- ✅ Dark mode через CSS-переменные + Zustand persist
- ✅ Lazy loading страниц через React.lazy + Suspense
- ✅ Sonner toast-уведомления

## Задачи

### 5.1 Подготовка фронтенда
(выполнено, см. выше)

### 5.2 Общие компоненты (shadcn/ui)
(выполнено, см. выше)

### 5.3 Страницы (по ТЗ §6.2)

Создать страницы с React Router:

| Route | Страница | Описание |
|---|---|---|
| `/login` | LoginPage | Форма входа |
| `/` | → redirect `/dashboard` | |
| `/dashboard` | DashboardPage | KPI-карточки, графики, лента активности |
| `/debtors` | DebtorsPage | Таблица должников с поиском и фильтрами |
| `/debtors/:id` | DebtorDetailPage | Табы: Профиль, Договоры, PTP, Контакты, История |
| `/contracts` | ContractsPage | Таблица контрактов |
| `/pipeline` | PipelinePage | Kanban-доска |
| `/tasks` | TasksPage | Журнал задач + календарь |
| `/analytics` | AnalyticsPage | Графики, экспорт |
| `/settings` | SettingsPage | Профиль, уведомления (Admin: пользователи, этапы pipeline) |
| `*` | NotFoundPage | 404 |

### 5.4 Мобильная адаптация (ТЗ §6.3)

Breakpoints:
- Mobile: < 640px (single column, bottom nav или hamburger)
- Tablet: 640px-1024px (collapsible sidebar, 2 columns)
- Desktop: > 1024px (full layout)

Специальные адаптации:
- DataTable → card layout на мобильном
- Kanban → горизонтальный скролл или табы
- Модальные окна → fullscreen на мобильном
- Touch targets ≥ 44px

### 5.5 Dark Mode

CSS-переменные через `:root` и `.dark` класс (см. ТЗ §6.1 цветовая схема).

### Критерии приёмки
- [x] Все страницы из таблицы рендерятся
- [x] Роутинг работает (URL меняется, refresh не ломается)
- [x] Авторизация → redirect на /dashboard
- [x] Данные загружаются с реальных API через TanStack Query
- [x] Kanban drag-and-drop реализован
- [x] На 320px — нет горизонтального скролла (mobile layout)
- [x] Dark mode переключается

---


# Фаза 6 — Тестирование

**Оценка**: 2-3 дня | **Зависимости**: Фазы 1-5

## Задачи (по ТЗ §11)

### 6.1 Backend Unit Tests (для каждого сервиса)

```bash
# В каждом сервисе
npm install -D @nestjs/testing jest @types/jest ts-jest supertest @types/supertest
```

Обязательные тесты:
- `auth.service.spec.ts` — login/logout/refresh/register
- `debtors.service.spec.ts` — CRUD + search + soft delete + history
- `ptp-cron.service.spec.ts` — broken PTP detection
- `payments.service.spec.ts` — платёж → обновление remainingAmount
- `pipeline.service.spec.ts` — move validation

### 6.2 Integration/E2E Tests (из ТЗ §11)

- User registration → login → me → refresh → logout
- Create debtor → add contract → assign → pipeline move → complete
- PTP → payment flow
- Task creation → completion

### 6.3 Frontend Tests

```bash
cd frontend
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom msw
```

Тесты компонентов: LoginPage, DebtorsTable, KanbanBoard, TaskList, Modal.

### Критерии приёмки
- [x] `npm test` проходит во всех сервисах
- [x] Coverage > 70% (бэкенд) и > 60% (фронтенд)
- [x] E2E тесты основных user flows проходят

---

# Фаза 7 — Деплой на VPS

**Оценка**: 1-2 дня | **Зависимости**: Фазы 0-6

## Задачи

### 7.1 docker-compose.prod.yml

Аналогичен dev, но:
- Frontend собирается в static files → nginx отдаёт
- Нет volume mounts для hot-reload
- Добавлены restart policies
- Env variables из `.env` файла на VPS

### 7.2 CI/CD (GitHub Actions)

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [auth, users, debtors, pipeline, tasks, interactions, ptp, analytics, notifications]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: cd services/${{ matrix.service }}-service && npm ci
      - run: cd services/${{ matrix.service }}-service && npm run lint
      - run: cd services/${{ matrix.service }}-service && npm test
  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: cd frontend && npm ci
      - run: cd frontend && npm run lint
      - run: cd frontend && npm test
      - run: cd frontend && npm run build
```

### 7.3 Деплой на VPS

```bash
# На VPS:
ssh user@vps
cd /opt/soft-collection-crm
git pull
docker-compose -f docker-compose.prod.yml up -d --build
```

### 7.4 SSL (Let's Encrypt)

Nginx конфигурация с Certbot для HTTPS.

### 7.5 Бэкапы

Cron-скрипт `infra/backup/backup.sh`:
```bash
#!/bin/bash
pg_dump -h localhost -U crm_user soft_collection_crm | gzip > /backups/crm_$(date +%Y%m%d_%H%M%S).sql.gz
find /backups -name "crm_*.sql.gz" -mtime +30 -delete
```

### Критерии приёмки
- [ ] `docker-compose -f docker-compose.prod.yml up -d` работает
- [ ] Все сервисы доступны через Nginx gateway
- [ ] HTTPS работает
- [ ] Бэкапы создаются по расписанию

---

# Финальный чеклист

## Функциональность (по ТЗ §9)

- [x] Регистрация/авторизация работает (JWT + refresh)
- [x] RBAC: 4 роли с гранулярными permissions (ТЗ §7.3)
- [x] CRUD для всех сущностей (8 модулей)
- [x] Импорт 10,000 записей < 30 секунд
- [x] Поиск возвращает результаты < 500ms
- [x] Kanban drag-and-drop без лагов
- [x] PTP → Payment → Auto-close contract flow
- [x] Cron: автоматическая проверка просроченных PTP
- [x] In-app уведомления через WebSocket
- [x] Экспорт отчётов в Excel

## Качество кода

- [x] ESLint: 0 errors во всех сервисах и фронтенде
- [x] TypeScript strict mode: no `any`
- [x] Test coverage > 70%
- [x] Swagger документация для каждого сервиса

## Производительность (ТЗ §9)

- [x] Lighthouse Performance > 90
- [x] First Contentful Paint < 1.5s
- [x] API response time < 200ms (p95)
- [x] Database queries < 100ms (p95)
- [x] Bundle size < 500KB (gzipped)

## Безопасность (ТЗ §7)

- [x] Helmet.js на каждом сервисе
- [x] Rate limiting на API Gateway
- [x] CORS whitelist
- [x] JWT: access 15min, refresh 7d, HttpOnly cookie
- [x] Input validation (class-validator)
- [x] SQL injection prevention (Prisma)
- [x] XSS protection

## Мобильная адаптация (ТЗ §6.3)

- [x] 320px — нет горизонтального скролла
- [x] Sidebar → hamburger menu на мобильном
- [x] Таблицы → card view на мобильном
- [x] Touch targets ≥ 44px
- [x] Cross-browser: Chrome, Firefox, Safari, Edge

## Микросервисная архитектура

- [x] Каждый сервис запускается независимо
- [x] NATS события доставляются между сервисами
- [x] Падение одного сервиса не роняет остальные
- [x] `docker-compose up --scale tasks-service=2` работает
- [x] Обновление одного сервиса без остановки остальных

## Документация (ТЗ §10)

- [x] README.md (overview, setup, architecture)
- [x] Swagger/OpenAPI на каждом сервисе (`/docs`)
- [x] .env.example с описанием всех переменных
- [x] CONTRIBUTING.md
- [x] CHANGELOG.md

---

**Начинайте с Фазы 0 и двигайтесь последовательно. Каждая фаза имеет чёткие критерии приёмки — не переходите к следующей, пока все чекбоксы текущей не отмечены.**
