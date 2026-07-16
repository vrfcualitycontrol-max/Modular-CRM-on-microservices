# 🏦 Soft Collection CRM — Микросервисная архитектура

> CRM-система управления взысканием задолженностей (soft collection) на базе NestJS микросервисов.

[![CI](https://github.com/your-org/soft-collection-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/soft-collection-crm/actions/workflows/ci.yml)

---

## 📋 Содержание

- [Архитектура](#архитектура)
- [Быстрый старт](#быстрый-старт)
- [Порты сервисов](#порты-сервисов)
- [Структура репозитория](#структура-репозитория)
- [Разработка](#разработка)
- [Переменные окружения](#переменные-окружения)

---

## Архитектура

```
Browser → Nginx API Gateway (:8080)
              ↓
    ┌─────────┼─────────────────────────┐
    │         │                         │
auth:3001  debtors:3003  ...  notifications:3009
    │         │                         │
    └─────────┼─────────────────────────┘
              ↓ NATS JetStream (events)
    ┌─────────┼─────────────────────────┐
PostgreSQL:5433 (9 schemas)     Redis:6379
```

**Технологический стек:**
- **Бэкенд:** NestJS + Prisma ORM + TypeScript
- **БД:** PostgreSQL 16 (9 отдельных schemas)
- **Кэш/Очереди:** Redis 7 + BullMQ
- **Шина событий:** NATS 2.10 JetStream
- **Gateway:** Nginx
- **Фронтенд:** React 19 + Vite + shadcn/ui + TanStack Query

---

## Быстрый старт

### Требования
- Docker Desktop ≥ 4.0
- Node.js 22+ (для локальной разработки без Docker)

### 1. Клонирование и настройка
```bash
git clone <repo-url>
cd soft-collection-crm
cp .env.example .env
# Отредактируйте .env — установите JWT_SECRET
```

### 2. Запуск инфраструктуры
```bash
# Только БД, Redis и NATS:
docker compose up -d postgres redis nats

# Проверить здоровье:
docker compose ps
```

### 3. Запуск всех сервисов (после реализации)
```bash
docker compose up -d

# Проверить:
docker compose ps
curl http://localhost:8080/api/auth/health
```

### 4. Наполнение базы данных тестовыми данными (Seed)
Для входа в CRM под тестовыми учетными записями выполните сидирование баз данных:
```bash
# Сидирование пользователей и ролей:
docker compose exec auth-service npm run db:seed

# Сидирование Kanban стадий воронки:
docker compose exec pipeline-service npm run db:seed
```
Тестовые учетные записи:
- **Администратор:** admin@crm.local / password123
- **Руководитель (Manager):** manager@crm.local / password123
- **Сотрудник 1:** collector1@crm.local / password123
- **Сотрудник 2:** collector2@crm.local / password123

### 5. Масштабирование сервиса
```bash
# Запустить 3 реплики tasks-service:
docker compose up --scale tasks-service=3 -d
```

---

## Dev vs Production Конфигурации

### Локальная разработка (Dev)
- Запуск через `docker-compose.yml` на порту **8080** (API Gateway) и **5173** (Vite Dev Server с HMR).
- База данных PostgreSQL запущена на внешнем порту **5433**.
- Все микросервисы монтируют локальные папки с исходным кодом (`src`) в режиме реального времени.

### Продакшн (Production)
- Запуск через `docker-compose.prod.yml` на стандартных портах **80** (HTTP) и **443** (HTTPS с SSL).
- Все микросервисы собираются в легковесные контейнеры без монтирования локального кода.
- Статический фронтенд собирается с помощью Vite (`npm run build`) и раздается сервером Nginx напрямую.
- Для аналитики используется readonly-пользователь базы данных `crm_analytics_ro` во избежание изменения критических данных должников.

---

## Порты сервисов

| Сервис | Хост-порт | Описание |
|---|---|---|
| **API Gateway (Nginx)** | **8080** | Единая точка входа для всех API |
| **Frontend (Vite dev)** | 5173 | React SPA (только dev) |
| **PostgreSQL** | 5433 | БД (внутри сети: 5432) |
| **Redis** | 6379 | Кэш и очереди |
| **NATS** | 4222 | Message bus |
| **NATS Monitor** | 8222 | Web UI мониторинга NATS |
| auth-service | 3001 | Swagger: http://localhost:3001/docs |
| users-service | 3002 | Swagger: http://localhost:3002/docs |
| debtors-service | 3003 | Swagger: http://localhost:3003/docs |
| pipeline-service | 3004 | Swagger: http://localhost:3004/docs |
| tasks-service | 3005 | Swagger: http://localhost:3005/docs |
| interactions-service | 3006 | Swagger: http://localhost:3006/docs |
| ptp-service | 3007 | Swagger: http://localhost:3007/docs |
| analytics-service | 3008 | Swagger: http://localhost:3008/docs |
| notifications-service | 3009 | Swagger: http://localhost:3009/docs |

> ⚠️ Порты 80 и 5432 используются другим проектом (QC Dashboard).  
> CRM использует **8080** для gateway и **5433** для PostgreSQL.

---

## Структура репозитория

```
soft-collection-crm/
├── services/                 # 9 независимых NestJS-микросервисов
│   ├── auth-service/         # JWT auth, refresh tokens, RBAC
│   ├── users-service/        # Управление пользователями
│   ├── debtors-service/      # Должники, контракты, импорт
│   ├── pipeline-service/     # Kanban-воронка
│   ├── tasks-service/        # Задачи, напоминания, cron
│   ├── interactions-service/ # Лог контактов, скрипты
│   ├── ptp-service/          # PTP, платежи, cron PTP
│   ├── analytics-service/    # KPI, отчёты, Excel
│   └── notifications-service/# In-app, email, WebSocket
├── frontend/                 # React SPA (Vite + shadcn/ui)
├── infra/
│   ├── nginx/                # API Gateway конфиги
│   ├── init-schemas.sql      # Инициализация PostgreSQL schemas
│   └── backup/               # Backup скрипты
├── shared/types/             # Общие TypeScript типы (NATS events, DTO)
├── .github/workflows/        # CI/CD (lint + test + build)
├── docker-compose.yml        # Development
├── docker-compose.prod.yml   # Production (TODO)
└── MASTER_PLAN.md            # Детальный план разработки
```

---

## Разработка

### Запуск отдельного сервиса локально (без Docker)
```bash
cd services/auth-service
cp ../../.env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

### Тесты
```bash
# В конкретном сервисе:
cd services/auth-service
npm test
npm run test:coverage

# Фронтенд:
cd frontend
npm test
```

### Линтинг
```bash
cd services/auth-service
npm run lint

cd frontend
npm run lint
```

---

## Переменные окружения

Скопируйте `.env.example` в `.env` и заполните:

| Переменная | Описание | Обязательно |
|---|---|---|
| `JWT_SECRET` | Секрет для подписи JWT (мин. 32 символа) | ✅ |
| `POSTGRES_PASSWORD` | Пароль PostgreSQL | ✅ |
| `SMTP_HOST` | SMTP сервер для email (forgot-password) | ❌ |
| `SMTP_USER` | SMTP логин | ❌ |
| `SMTP_PASS` | SMTP пароль | ❌ |

---

## 📚 Документация

- [MASTER_PLAN.md](./MASTER_PLAN.md) — детальный план разработки по фазам
- [ТЗ для модульного CRM для SC.md](./ТЗ%20для%20модульного%20CRM%20для%20SC.md) — первичное техническое задание
- Swagger UI каждого сервиса: `http://localhost:<port>/docs` (в dev-режиме)
