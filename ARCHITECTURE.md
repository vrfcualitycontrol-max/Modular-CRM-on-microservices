# 🏗️ Архитектура системы — Soft Collection CRM

## Обзор

**Soft Collection CRM** — это модульная система управления взысканием задолженностей, построенная на **микросервисной архитектуре** с событийно-ориентированным взаимодействием.

---

## Архитектурная диаграмма

```
┌─────────────────────────────────────────────────────────────────┐
│                        КЛИЕНТ (браузер)                          │
│              React SPA (Vite + TypeScript + shadcn/ui)           │
└─────────────────────────┬───────────────────────────────────────┘
                          │ HTTP / WebSocket
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API GATEWAY (Nginx)                          │
│          Маршрутизация, Rate Limiting, Gzip, SSL                 │
│                       Порт: 8080 (dev)                           │
└──────┬───────┬───────┬───────┬───────┬───────┬───────┬──────────┘
       │       │       │       │       │       │       │
       ▼       ▼       ▼       ▼       ▼       ▼       ▼
  auth   users  debt pipeline tasks  inter  ptp  analyt  notif
  3001   3002   3003   3004   3005   3006   3007   3008   3009

┌─────────────────────────────────────────────────────────────────┐
│                      ИНФРАСТРУКТУРА                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  PostgreSQL   │  │    Redis     │  │   NATS JetStream     │   │
│  │   (port 5432) │  │  (port 6379) │  │     (port 4222)      │   │
│  │  9 схем БД    │  │  BullMQ      │  │  Event bus (pub/sub)  │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Микросервисы

| Сервис | Порт | Схема БД | Назначение |
|---|:---:|---|---|
| **auth-service** | 3001 | `auth` | JWT-авторизация, управление сессиями, восстановление пароля |
| **users-service** | 3002 | `auth` | Управление пользователями, RBAC-роли |
| **debtors-service** | 3003 | `debtors` | CRUD должников и контрактов, импорт CSV/XLSX |
| **pipeline-service** | 3004 | `pipeline` | Kanban-воронка, перемещение контрактов по стадиям |
| **tasks-service** | 3005 | `tasks` | Задачи, напоминания, автосоздание по NATS событиям |
| **interactions-service** | 3006 | `interactions` | Лог взаимодействий, скрипты разговоров |
| **ptp-service** | 3007 | `ptp` | Promise-to-Pay, платежи, импорт банковских выписок |
| **analytics-service** | 3008 | — (raw SQL) | KPI, дашборд, аналитика, экспорт Excel |
| **notifications-service** | 3009 | `notifications` | In-app уведомления, WebSocket push, email |

---

## Схема базы данных

Все сервисы используют **одну физическую БД** `soft_collection_crm` с разделением на **9 схем** (по одной на сервис):

```
soft_collection_crm (PostgreSQL)
├── auth          — users, refresh_tokens
├── debtors       — debtors, contracts, debtor_history
├── pipeline      — pipeline_stages, contract_pipeline
├── tasks         — tasks, task_comments
├── interactions  — interactions, scripts
├── ptp           — ptp_records, payments
├── analytics     — (только read-only пользователь, no own tables)
├── notifications — notifications, notification_settings
└── public        — (системная схема)
```

**Analytics-service** имеет доступ ко всем схемам через пользователя `crm_analytics_ro` с правами `SELECT`.

---

## Коммуникация между сервисами

### Синхронная (HTTP)
- Фронтенд → Nginx → Микросервис
- Нет прямых HTTP-вызовов между сервисами

### Асинхронная (NATS JetStream)
Все сервисы подключаются к NATS и могут публиковать/подписываться на события:

| Событие | Издатель | Подписчики |
|---|---|---|
| `debtor.created` | debtors-service | — |
| `debtor.updated` | debtors-service | — |
| `contract.created` | debtors-service | **pipeline-service** (автопостановка в воронку) |
| `contract.status_changed` | debtors-service | — |
| `pipeline.moved` | pipeline-service | **tasks-service** (автозадача), **interactions-service** (лог), **notifications-service** |
| `task.overdue` | tasks-service (cron) | **notifications-service** |
| `ptp.broken` | ptp-service (cron) | **tasks-service** (перезвон), **notifications-service** |
| `payment.received` | ptp-service | **debtors-service** (обновление remainingAmount) |
| `interaction.created` | interactions-service | — |

---

## Стек технологий

### Backend
| Технология | Версия | Назначение |
|---|---|---|
| Node.js | 22.x | Runtime |
| NestJS | 10.x | Framework |
| TypeScript | 5.x | Language |
| Prisma ORM | 5.x | Database access |
| class-validator | 0.14.x | DTO validation |
| Passport + JWT | — | Authentication |
| BullMQ | 5.x | Background jobs (cron via Redis) |
| nodemailer | 6.x | Email (notifications-service) |
| ExcelJS | 4.x | Excel export (analytics-service) |
| xlsx | 0.18.x | Excel import (debtors/ptp-service) |
| Socket.IO | 4.x | WebSocket (notifications-service) |
| Swagger/OpenAPI | 7.x | API documentation |
| Helmet | 7.x | Security headers |

### Frontend
| Технология | Версия | Назначение |
|---|---|---|
| React | 18.x | UI framework |
| Vite | 5.x | Build tool |
| TypeScript | 5.x | Language |
| Tailwind CSS | 3.x | Styling |
| shadcn/ui | — | Component library |
| TanStack Query | 5.x | Server state management |
| Zustand | 4.x | Client state management |
| Recharts | 2.x | Charts |
| @hello-pangea/dnd | — | Drag-and-drop (Kanban) |
| react-router-dom | 6.x | Routing |
| Lucide React | — | Icons |

### Инфраструктура
| Технология | Версия | Назначение |
|---|---|---|
| PostgreSQL | 16 | Primary database |
| Redis | 7.x | Cache + BullMQ queues |
| NATS | 2.10 + JetStream | Message broker |
| Nginx | 1.27 | API Gateway + reverse proxy |
| Docker + Compose | — | Containerization |
| GitHub Actions | — | CI/CD |

---

## Безопасность

### Аутентификация и авторизация
- **JWT Access Token** — срок жизни 15 минут, передаётся в `Authorization: Bearer <token>`
- **JWT Refresh Token** — срок жизни 7 дней, хранится в **HttpOnly cookie** (недоступен JavaScript)
- **Token rotation** — при каждом обновлении access token старый refresh token инвалидируется
- **RBAC** — 4 роли: `ADMIN`, `MANAGER`, `COLLECTOR`, `VIEWER` с разными правами

### Защита от атак
- **Helmet.js** — заголовки безопасности (CSP, HSTS, X-Frame-Options, etc.) на всех 9 сервисах
- **Rate limiting** — Nginx: 5 req/s для auth эндпоинтов, 30 req/s для API
- **SQL injection** — `$queryRaw` (параметризованные запросы) вместо `$queryRawUnsafe`
- **CORS** — настраивается через `ALLOWED_ORIGINS` env (в prod обязательно задать whitelist)
- **Валидация** — `class-validator` на всех DTO, `whitelist: true` запрещает лишние поля
- **bcrypt** — хэширование паролей (cost factor 10)

### Права доступа к БД
- `crm_user` — полный доступ ко всем схемам (для сервисов)
- `crm_analytics_ro` — только SELECT права для `analytics-service`

---

## Структура проекта

```
Modular CRM on Microservices/
├── services/                    # 9 микросервисов NestJS
│   ├── auth-service/
│   ├── users-service/
│   ├── debtors-service/
│   ├── pipeline-service/
│   ├── tasks-service/
│   ├── interactions-service/
│   ├── ptp-service/
│   ├── analytics-service/
│   └── notifications-service/
├── frontend/                    # React SPA (Vite)
│   └── src/
│       ├── api/                 # TanStack Query + axios
│       ├── components/          # Общие компоненты
│       ├── pages/               # Страницы (9)
│       ├── store/               # Zustand stores
│       ├── hooks/               # Кастомные хуки
│       └── types/               # TypeScript типы
├── infra/                       # Инфраструктурные конфиги
│   ├── nginx/                   # nginx.conf + upstream configs
│   └── init-schemas.sql         # Инициализация схем PostgreSQL
├── shared/                      # Общие типы
│   └── types/
│       ├── dto.ts               # DTO типы
│       └── events.ts            # NATS event типы
├── .github/workflows/           # CI/CD пайплайны
│   ├── ci.yml                   # Lint + Test + Build
│   └── deploy.yml               # Deploy to production
├── docker-compose.yml           # Dev окружение
├── docker-compose.prod.yml      # Production окружение
├── .env.example                 # Шаблон переменных окружения
└── README.md
```

---

## Порядок обработки запроса (пример: создание задачи)

```
1. Frontend (TasksPage.tsx)
   → POST /api/tasks (через TanStack Query mutation)
   
2. Nginx (API Gateway)
   → маршрутизация /api/tasks/ → tasks-service:3005
   
3. tasks-service (tasks.controller.ts)
   → @Post() handler
   → JwtAuthGuard validates JWT
   → @GetUser() extracts userId
   
4. tasks.service.ts
   → createTask(dto, userId)
   → Prisma: task.create({data: {...}})
   → PostgreSQL schema 'tasks'
   
5. Response
   → 201 Created + { id, title, status, ... }
   → TanStack Query invalidates ['tasks'] cache
   → UI re-renders with new task
```

---

## Мониторинг и логирование

- Каждый сервис имеет `GET /health` endpoint для health checks
- Nginx логирует все входящие запросы с timestamp, статусом и временем обработки
- NestJS Logger используется во всех критических местах (NATS обработчики, cron задачи)
- Docker Compose пишет логи в stdout/stderr (просматриваются через `docker compose logs`)
- В production: рекомендуется настроить сбор логов через Loki/ELK или UptimeRobot
