# 📋 ТЕХНИЧЕСКОЕ ЗАДАНИЕ ДЛЯ LOVABLE
## CRM Constructor для Soft Collection (Planning Mode)

---

## 🎯 РАЗДЕЛ 1: ОБЩАЯ ИНФОРМАЦИЯ О ПРОЕКТЕ

### 1.1 Наименование проекта
**Soft Collection CRM** — модульная система управления процессом взыскания задолженностей

### 1.2 Тип проекта
Web-приложение (SaaS) с микросервисной архитектурой

### 1.3 Цель проекта
Автоматизация работы отдела взыскания для управления портфелем из 10,000+ договоров с возможностью масштабирования до полноценного CRM-конструктора

### 1.4 Целевая аудитория
- Коллекторские агентства
- Финтех-компании с кредитным портфелем
- Банки (отделы взыскания)
- Микрокредитные организации

---

## 📐 РАЗДЕЛ 2: АРХИТЕКТУРНЫЕ ТРЕБОВАНИЯ

### 2.1 Архитектурный стиль
```
• Микросервисная архитектура (Modular Monolith для MVP)
• REST API для синхронных запросов
• Event-driven для асинхронных операций
• Централизованное хранилище данных
```

### 2.2 Принципы проектирования
```
✓ Separation of Concerns (разделение ответственности)
✓ DRY (Don't Repeat Yourself)
✓ KISS (Keep It Simple, Stupid)
✓ Модульность (каждый модуль независим)
✓ Масштабируемость (горизонтальная и вертикальная)
```

### 2.3 Слои архитектуры
```
┌─────────────────────────────────────┐
│   Presentation Layer (Frontend)     │
│   • Next.js 14 (App Router)         │
│   • React Server Components         │
│   • Tailwind CSS + shadcn/ui        │
└─────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────┐
│   API Gateway Layer                 │
│   • Next.js API Routes              │
│   • Middleware (auth, validation)   │
└─────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────┐
│   Application Layer (Backend)       │
│   • NestJS модули                   │
│   • Business Logic                  │
│   • DTO Validation                  │
└─────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────┐
│   Domain Layer                      │
│   • Entities                        │
│   • Repositories                    │
│   • Domain Services                 │
└─────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────┐
│   Infrastructure Layer              │
│   • PostgreSQL (TypeORM/Prisma)     │
│   • Redis (cache, queues)           │
│   • File Storage (S3/Local)         │
└─────────────────────────────────────┘
```

---

## 🔧 РАЗДЕЛ 3: ТЕХНОЛОГИЧЕСКИЙ СТЕК

### 3.1 Backend
```yaml
Runtime: Node.js 20.x+
Framework: NestJS 10.x
Language: TypeScript 5.x
ORM: Prisma ORM 5.x
Validation: class-validator, class-transformer
API Docs: Swagger/OpenAPI 6.x
Authentication: JWT (jsonwebtoken), Passport
Password Hashing: bcrypt
File Upload: multer
Email: nodemailer
Queues: Bull/BullMQ
```

### 3.2 Frontend
```yaml
Framework: Next.js 14.x (App Router)
Language: TypeScript 5.x
UI Library: React 18.x
Styling: Tailwind CSS 3.x
UI Components: shadcn/ui
State Management: Zustand
Data Fetching: TanStack Query (React Query)
Forms: React Hook Form + Zod
Charts: Recharts / Chart.js
Tables: TanStack Table
Date Handling: date-fns
```

### 3.3 Database
```yaml
Primary DB: PostgreSQL 15.x
Cache: Redis 7.x
Search: PostgreSQL Full-Text Search (MVP)
Migrations: Prisma Migrate
```

### 3.4 Infrastructure
```yaml
Containerization: Docker + Docker Compose
Web Server: Nginx
PM2: Process Manager
CI/CD: GitHub Actions
Monitoring: PM2 + Simple Logs
Backup: pg_dump + cron
```

### 3.5 Development Tools
```yaml
Package Manager: pnpm (рекомендуется) или npm
Monorepo: Turborepo (опционально)
Linting: ESLint + Prettier
Testing: Jest + Supertest (backend), Vitest + RTL (frontend)
Type Checking: TypeScript strict mode
Git Hooks: Husky + lint-staged
```

---

## 📦 РАЗДЕЛ 4: ФУНКЦИОНАЛЬНЫЕ МОДУЛИ (MVP)

### МОДУЛЬ 1: AUTH & USERS
**Приоритет:** P0 (Critical)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Регистрация нового пользователя
✅ Login/Logout (email + password)
✅ JWT токены (access + refresh)
✅ Восстановление пароля (email)
✅ Профиль пользователя
✅ Управление ролями (RBAC)
✅ 2FA (TOTP) — опционально для MVP
```

#### Сущности:
```typescript
User {
  id: UUID
  email: string (unique)
  passwordHash: string
  firstName: string
  lastName: string
  role: ENUM('admin', 'manager', 'collector', 'viewer')
  isActive: boolean
  createdAt: DateTime
  updatedAt: DateTime
  lastLoginAt: DateTime
}

RefreshToken {
  id: UUID
  userId: UUID (FK)
  token: string (unique)
  expiresAt: DateTime
  createdAt: DateTime
}
```

#### API Endpoints:
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/auth/me
PATCH  /api/auth/profile
POST   /api/auth/2fa/enable
POST   /api/auth/2fa/verify
```

---

### МОДУЛЬ 2: DEBTORS & CONTRACTS
**Приоритет:** P0 (Critical)  
**Статус:** Required for MVP

#### Функционал:
```
✅ CRUD должников
✅ Импорт из CSV/Excel (массовое создание)
✅ Привязка договоров к должнику
✅ Поиск (по ФИО, телефону, email, номеру договора)
✅ Фильтрация (по статусу, дате, коллектору)
✅ Пагинация списка
✅ История изменений данных
✅ Проверка на дубликаты
✅ Soft delete
```

#### Сущности:
```typescript
Debtor {
  id: UUID
  firstName: string
  lastName: string
  middleName: string?
  phone: string?
  email: string?
  passportSeries: string?
  passportNumber: string?
  address: string?
  dateOfBirth: Date?
  inn: string? (для юр.лиц)
  createdAt: DateTime
  updatedAt: DateTime
  createdBy: UUID (FK User)
  deletedAt: DateTime? (soft delete)
}

Contract {
  id: UUID
  debtorId: UUID (FK)
  contractNumber: string (unique)
  contractDate: Date
  totalAmount: Decimal
  remainingAmount: Decimal
  status: ENUM('active', 'paid', 'written_off', 'court', 'bankruptcy')
  daysOverdue: Int (computed)
  assignedTo: UUID (FK User) — назначенный коллектор
  createdAt: DateTime
  updatedAt: DateTime
}

DebtorHistory {
  id: UUID
  debtorId: UUID (FK)
  fieldName: string
  oldValue: string?
  newValue: string?
  changedBy: UUID (FK User)
  changedAt: DateTime
}
```

#### API Endpoints:
```
# Debtors
GET    /api/debtors
POST   /api/debtors
GET    /api/debtors/:id
PATCH  /api/debtors/:id
DELETE /api/debtors/:id (soft)
POST   /api/debtors/import
GET    /api/debtors/:id/contracts
GET    /api/debtors/:id/history

# Contracts
GET    /api/contracts
POST   /api/contracts
GET    /api/contracts/:id
PATCH  /api/contracts/:id
PATCH  /api/contracts/:id/status
GET    /api/contracts/search
```

---

### МОДУЛЬ 3: PIPELINE & STAGES
**Приоритет:** P0 (Critical)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Kanban board (воронка взыскания)
✅ Настраиваемые этапы (stages)
✅ Drag-and-drop карточек
✅ Перемещение между этапами
✅ Отображение метрик по этапам
✅ Фильтрация по коллектору/дате
✅ Quick view карточки договора
```

#### Сущности:
```typescript
PipelineStage {
  id: UUID
  name: string
  orderIndex: Int
  color: string (hex)
  isActive: boolean
}

ContractPipeline {
  id: UUID
  contractId: UUID (FK)
  stageId: UUID (FK)
  assignedTo: UUID (FK User)
  enteredAt: DateTime
  deadline: DateTime?
  exitedAt: DateTime?
}
```

#### Стандартные этапы воронки:
```
1. New (новый договор)
2. Contacted (первый контакт установлен)
3. Negotiation (переговоры)
4. PTP (обещание оплаты получено)
5. Payment Pending (ожидание оплаты)
6. Paid (оплачено)
7. Overdue (просрочено PTP)
8. Escalated (эскалировано/суд)
```

#### API Endpoints:
```
GET    /api/pipeline/stages
POST   /api/pipeline/stages
PATCH  /api/pipeline/stages/:id
GET    /api/pipeline/contracts
PATCH  /api/pipeline/move
GET    /api/pipeline/stats
```

---

### МОДУЛЬ 4: TASKS & REMINDERS
**Приоритет:** P1 (High)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Создание задач (ручное и авто)
✅ Назначение исполнителя
✅ Приоритеты (low, medium, high, urgent)
✅ Дедлайны
✅ Типы задач (call, email, sms, meeting, document)
✅ Статусы задач (pending, in_progress, completed, cancelled)
✅ Календарь задач
✅ Мои задачи / Все задачи
✅ Уведомления о просрочке
✅ Быстрое завершение задачи
```

#### Сущности:
```typescript
Task {
  id: UUID
  title: string
  description: string?
  contractId: UUID (FK)?
  debtorId: UUID (FK)?
  assignedTo: UUID (FK User)
  createdBy: UUID (FK User)
  priority: ENUM('low', 'medium', 'high', 'urgent')
  type: ENUM('call', 'email', 'sms', 'meeting', 'document', 'other')
  status: ENUM('pending', 'in_progress', 'completed', 'cancelled')
  dueDate: DateTime
  completedAt: DateTime?
  createdAt: DateTime
  updatedAt: DateTime
}

TaskComment {
  id: UUID
  taskId: UUID (FK)
  userId: UUID (FK)
  comment: string
  createdAt: DateTime
}
```

#### API Endpoints:
```
GET    /api/tasks
POST   /api/tasks
GET    /api/tasks/:id
PATCH  /api/tasks/:id
DELETE /api/tasks/:id
PATCH  /api/tasks/:id/complete
GET    /api/tasks/calendar
GET    /api/tasks/my
POST   /api/tasks/bulk-create
```

---

### МОДУЛЬ 5: INTERACTIONS & LOGS
**Приоритет:** P1 (High)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Логирование всех взаимодействий
✅ Типы: звонок, email, SMS, WhatsApp, встреча, заметка
✅ Привязка к договору/должнику
✅ Шаблоны скриптов разговоров
✅ Быстрые заметки (quick notes)
✅ История по должнику
✅ Длительность звонка
✅ Результат взаимодействия
```

#### Сущности:
```typescript
Interaction {
  id: UUID
  contractId: UUID (FK)
  debtorId: UUID (FK)
  userId: UUID (FK)
  type: ENUM('call', 'email', 'sms', 'whatsapp', 'meeting', 'note')
  direction: ENUM('inbound', 'outbound')
  subject: string?
  description: string
  duration: Int? (seconds, для звонков)
  status: ENUM('scheduled', 'completed', 'cancelled')
  result: string? (outcome)
  heldAt: DateTime
  recordingUrl: string?
  createdAt: DateTime
}

Script {
  id: UUID
  title: string
  category: string
  content: string (HTML/Markdown)
  isActive: boolean
  createdBy: UUID (FK)
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### API Endpoints:
```
GET    /api/interactions
POST   /api/interactions
GET    /api/interactions/:id
DELETE /api/interactions/:id
GET    /api/interactions/debtor/:debtorId
GET    /api/scripts
POST   /api/scripts
PATCH  /api/scripts/:id
DELETE /api/scripts/:id
```

---

### МОДУЛЬ 6: PTP & PAYMENTS
**Приоритет:** P0 (Critical)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Фиксация PTP (Promise to Pay)
✅ Дата обещания, сумма, способ оплаты
✅ Статусы PTP (pending, fulfilled, broken, partial)
✅ Напоминания о приближении даты
✅ Фактические платежи (ручной ввод)
✅ Привязка платежа к PTP
✅ PTP Fulfillment Rate (метрика)
✅ История PTP по должнику
```

#### Сущности:
```typescript
PTP {
  id: UUID
  contractId: UUID (FK)
  debtorId: UUID (FK)
  promisedAmount: Decimal
  promisedDate: Date
  paymentMethod: string?
  notes: string?
  status: ENUM('pending', 'fulfilled', 'broken', 'partial')
  createdBy: UUID (FK)
  createdAt: DateTime
  fulfilledAt: DateTime?
  actualAmount: Decimal?
}

Payment {
  id: UUID
  contractId: UUID (FK)
  debtorId: UUID (FK)
  ptpId: UUID (FK)?
  amount: Decimal
  paymentDate: Date
  paymentMethod: string
  transactionId: string?
  source: ENUM('manual', 'api', 'import', 'bank_webhook')
  createdBy: UUID (FK)
  createdAt: DateTime
}
```

#### API Endpoints:
```
# PTP
GET    /api/ptp
POST   /api/ptp
GET    /api/ptp/:id
PATCH  /api/ptp/:id
PATCH  /api/ptp/:id/fulfill
PATCH  /api/ptp/:id/broken
GET    /api/ptp/upcoming
GET    /api/ptp/debtor/:debtorId

# Payments
GET    /api/payments
POST   /api/payments
POST   /api/payments/import
GET    /api/analytics/ptp-fulfillment-rate
```

---

### МОДУЛЬ 7: ANALYTICS & REPORTING
**Приоритет:** P1 (High)  
**Статус:** Required for MVP

#### Функционал:
```
✅ Дашборд с KPI
✅ Collection Rate (процент взыскания)
✅ PTP Fulfillment Rate
✅ Активность коллекторов
✅ Конверсия воронки
✅ Старение просрочки (aging)
✅ Экспорт отчётов (Excel/CSV)
✅ Графики и диаграммы
```

#### Ключевые метрики:
```typescript
Metrics {
  totalDebtors: Int
  totalContracts: Int
  totalDebt: Decimal
  collectedAmount: Decimal (period)
  collectionRate: Decimal (%) 
  ptpFulfillmentRate: Decimal (%)
  activePTP: Int
  overduePTP: Int
  avgDaysToCollection: Int
  collectorActivity: {
    callsMade: Int
    tasksCompleted: Int
    ptpSecured: Int
  }
}
```

#### API Endpoints:
```
GET    /api/analytics/dashboard
GET    /api/analytics/collection-rate
GET    /api/analytics/ptp-fulfillment
GET    /api/analytics/collector-activity
GET    /api/analytics/pipeline-conversion
GET    /api/analytics/overdue-aging
POST   /api/analytics/export
```

---

### МОДУЛЬ 8: NOTIFICATIONS
**Приоритет:** P2 (Medium)  
**Статус:** Nice to have for MVP

#### Функционал:
```
✅ In-app уведомления (колокольчик)
✅ Email уведомления
✅ Настройки уведомлений
✅ Отметка прочитанным
✅ Типы: задача, PTP, назначение, система
```

#### Сущности:
```typescript
Notification {
  id: UUID
  userId: UUID (FK)
  title: string
  message: string
  type: ENUM('task_reminder', 'ptp_reminder', 'new_assignment', 'system')
  isRead: boolean
  link: string?
  createdAt: DateTime
}

NotificationSettings {
  id: UUID
  userId: UUID (FK)
  emailEnabled: boolean
  taskReminders: boolean
  ptpReminders: boolean
}
```

#### API Endpoints:
```
GET    /api/notifications
PATCH  /api/notifications/:id/read
PATCH  /api/notifications/read-all
GET    /api/notifications/unread-count
GET    /api/notifications/settings
PATCH  /api/notifications/settings
```

---

## 🗄️ РАЗДЕЛ 5: МОДЕЛЬ ДАННЫХ (PRISMA SCHEMA)

```prisma
// schema.prisma

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  admin
  manager
  collector
  viewer
}

enum ContractStatus {
  active
  paid
  written_off
  court
  bankruptcy
}

enum TaskPriority {
  low
  medium
  high
  urgent
}

enum TaskStatus {
  pending
  in_progress
  completed
  cancelled
}

enum TaskType {
  call
  email
  sms
  meeting
  document
  other
}

enum PTPStatus {
  pending
  fulfilled
  broken
  partial
}

enum InteractionType {
  call
  email
  sms
  whatsapp
  meeting
  note
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  passwordHash  String
  firstName     String
  lastName      String
  role          Role      @default(collector)
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  lastLoginAt   DateTime?
  
  assignedContracts Contract[]
  createdDebtors    Debtor[]
  tasksAssigned     Task[] @relation("AssignedTasks")
  tasksCreated      Task[] @relation("CreatedTasks")
  interactions      Interaction[]
  ptps              PTP[]
  payments          Payment[]
  notifications     Notification[]
  refreshTokens     RefreshToken[]
  
  @@index([email])
  @@index([role])
}

model RefreshToken {
  id        String   @id @default(uuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([token])
}

model Debtor {
  id              String    @id @default(uuid())
  firstName       String
  lastName        String
  middleName      String?
  phone           String?
  email           String?
  passportSeries  String?
  passportNumber  String?
  address         String?
  dateOfBirth     DateTime?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  createdBy       String
  deletedAt       DateTime?
  
  creator     User         @relation("CreatedDebtors", fields: [createdBy], references: [id])
  contracts   Contract[]
  interactions Interaction[]
  ptps        PTP[]
  payments    Payment[]
  history     DebtorHistory[]
  
  @@index([lastName, firstName])
  @@index([phone])
  @@index([email])
  @@index([deletedAt])
}

model Contract {
  id              String         @id @default(uuid())
  debtorId        String
  contractNumber  String         @unique
  contractDate    DateTime
  totalAmount     Decimal        @db.Decimal(15, 2)
  remainingAmount Decimal        @db.Decimal(15, 2)
  status          ContractStatus @default(active)
  daysOverdue     Int            @default(0)
  assignedTo      String?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  
  debtor       User?              @relation(fields: [assignedTo], references: [id])
  pipeline     ContractPipeline?
  tasks        Task[]
  interactions Interaction[]
  ptps         PTP[]
  payments     Payment[]
  
  @@index([debtorId])
  @@index([status])
  @@index([assignedTo])
  @@index([contractNumber])
}

model PipelineStage {
  id         String   @id @default(uuid())
  name       String
  orderIndex Int
  color      String   @default("#3b82f6")
  isActive   Boolean  @default(true)
  
  contracts ContractPipeline[]
  
  @@unique([orderIndex])
}

model ContractPipeline {
  id         String   @id @default(uuid())
  contractId String   @unique
  stageId    String
  assignedTo String?
  enteredAt  DateTime @default(now())
  deadline   DateTime?
  exitedAt   DateTime?
  
  contract Contract            @relation(fields: [contractId], references: [id], onDelete: Cascade)
  stage    PipelineStage       @relation(fields: [stageId], references: [id])
  assignee User?               @relation(fields: [assignedTo], references: [id])
  
  @@index([stageId])
  @@index([assignedTo])
}

model Task {
  id          String      @id @default(uuid())
  title       String
  description String?
  contractId  String?
  debtorId    String?
  assignedTo  String
  createdBy   String
  priority    TaskPriority @default(medium)
  type        TaskType
  status      TaskStatus   @default(pending)
  dueDate     DateTime
  completedAt DateTime?
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  
  contract    Contract?       @relation(fields: [contractId], references: [id])
  debtor      Debtor?         @relation(fields: [debtorId], references: [id])
  assignee    User            @relation("AssignedTasks", fields: [assignedTo], references: [id])
  creator     User            @relation("CreatedTasks", fields: [createdBy], references: [id])
  comments    TaskComment[]
  
  @@index([assignedTo])
  @@index([status])
  @@index([dueDate])
  @@index([contractId])
}

model TaskComment {
  id        String   @id @default(uuid())
  taskId    String
  userId    String
  comment   String
  createdAt DateTime @default(now())
  
  task Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user User @relation(fields: [userId], references: [id])
  
  @@index([taskId])
}

model Interaction {
  id          String           @id @default(uuid())
  contractId  String?
  debtorId    String
  userId      String
  type        InteractionType
  direction   String? // inbound/outbound
  subject     String?
  description String
  duration    Int? // seconds
  result      String?
  heldAt      DateTime
  recordingUrl String?
  createdAt   DateTime @default(now())
  
  contract Contract? @relation(fields: [contractId], references: [id])
  debtor   Debtor   @relation(fields: [debtorId], references: [id])
  user     User     @relation(fields: [userId], references: [id])
  
  @@index([debtorId])
  @@index([userId])
  @@index([heldAt])
  @@index([type])
}

model PTP {
  id             String    @id @default(uuid())
  contractId     String
  debtorId       String
  promisedAmount Decimal   @db.Decimal(15, 2)
  promisedDate   DateTime
  paymentMethod  String?
  notes          String?
  status         PTPStatus @default(pending)
  createdBy      String
  createdAt      DateTime  @default(now())
  fulfilledAt    DateTime?
  actualAmount   Decimal?  @db.Decimal(15, 2)
  
  contract Contract @relation(fields: [contractId], references: [id])
  debtor   Debtor   @relation(fields: [debtorId], references: [id])
  creator  User     @relation(fields: [createdBy], references: [id])
  payments Payment[]
  
  @@index([debtorId])
  @@index([promisedDate])
  @@index([status])
}

model Payment {
  id            String   @id @default(uuid())
  contractId    String
  debtorId      String
  ptpId         String?
  amount        Decimal  @db.Decimal(15, 2)
  paymentDate   DateTime
  paymentMethod String
  transactionId String?
  source        String   @default("manual")
  createdBy     String
  createdAt     DateTime @default(now())
  
  contract Contract? @relation(fields: [contractId], references: [id])
  debtor   Debtor   @relation(fields: [debtorId], references: [id])
  ptp      PTP?     @relation(fields: [ptpId], references: [id])
  creator  User     @relation(fields: [createdBy], references: [id])
  
  @@index([contractId])
  @@index([debtorId])
  @@index([paymentDate])
}

model DebtorHistory {
  id         String   @id @default(uuid())
  debtorId   String
  fieldName  String
  oldValue   String?
  newValue   String?
  changedBy  String
  changedAt  DateTime @default(now())
  
  debtor Debtor @relation(fields: [debtorId], references: [id], onDelete: Cascade)
  
  @@index([debtorId])
  @@index([changedAt])
}

model Notification {
  id        String   @id @default(uuid())
  userId    String
  title     String
  message   String
  type      String
  isRead    Boolean  @default(false)
  link      String?
  createdAt DateTime @default(now())
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([isRead])
  @@index([createdAt])
}

model Script {
  id        String   @id @default(uuid())
  title     String
  category  String
  content   String
  isActive  Boolean  @default(true)
  createdBy String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([category])
  @@index([isActive])
}
```

---

## 📊 РАЗДЕЛ 6: UI/UX ТРЕБОВАНИЯ

### 6.1 Дизайн-система
```
• Цветовая схема: 
  - Primary: #2563EB (blue-600)
  - Secondary: #64748B (slate-500)
  - Success: #10B981 (emerald-500)
  - Warning: #F59E0B (amber-500)
  - Danger: #EF4444 (red-500)
  
• Типографика:
  - Font Family: Inter, system-ui, sans-serif
  - Base Size: 16px
  - Scale: 12, 14, 16, 18, 20, 24, 30, 36, 48
  
• Компоненты: shadcn/ui (радиус 0.5rem)
• Иконки: Lucide React
• Анимации: Framer Motion (опционально)
```

### 6.2 Основные страницы

#### Dashboard (Главная)
```
Layout:
┌─────────────────────────────────────┐
│  Header (logo, user menu, notifs)   │
├──────────┬──────────────────────────┤
│  Sidebar │  Main Content Area       │
│  Menu    │  ┌────────────────────┐  │
│          │  │  KPI Cards (4-6)   │  │
│          │  ├────────────────────┤  │
│          │  │  Charts & Graphs   │  │
│          │  ├────────────────────┤  │
│          │  │  Recent Activity   │  │
│          │  │  Upcoming Tasks    │  │
│          │  └────────────────────┘  │
└──────────┴──────────────────────────┘

Components:
- StatsCard (x6)
- LineChart (Collection Rate)
- BarChart (PTP Fulfillment)
- PieChart (Pipeline Distribution)
- ActivityFeed
- TaskList (upcoming)
```

#### Debtors List
```
Layout:
┌─────────────────────────────────────┐
│  Page Header                        │
│  Title + Import Button + Filters    │
├─────────────────────────────────────┤
│  DataTable                          │
│  ┌──────────────────────────────┐  │
│  │ Columns:                     │  │
│  │ • ФИО                        │  │
│  │ • Телефон                    │  │
│  │ • Договор (кол-во)           │  │
│  │ • Общая сумма долга          │  │
│  │ • Статус                     │  │
│  │ • Коллектор                  │  │
│  │ • Actions (view, edit)       │  │
│  └──────────────────────────────┘  │
│  Pagination + PageSize             │
└─────────────────────────────────────┘

Features:
- Search (debtor name, phone, email)
- Filters (status, collector, date range)
- Sort (any column)
- Bulk actions (assign, export)
- Quick view modal
```

#### Pipeline Board (Kanban)
```
Layout:
┌─────────────────────────────────────┐
│  Pipeline Header                    │
│  Title + Filters + Add Contract     │
├─────────────────────────────────────┤
│  Board (horizontal scroll)          │
│  ┌────┬────┬────┬────┬────┐        │
│  │New │Cont|Neg |PTP |Paid│        │
│  │ 3  │ 5  │ 2  │ 4  │ 8  │        │
│  ├────┼────┼────┼────┼────┤        │
│  │Card│Card│Card│Card│Card│        │
│  │Card│Card│Card│Card│Card│        │
│  │    │Card│    │Card│Card│        │
│  └────┴────┴────┴────┴────┘        │
└─────────────────────────────────────┘

Card Content:
- Contract Number
- Debtor Name
- Amount
- Days Overdue (badge)
- Assigned Collector (avatar)
- Due Date
- Priority indicator
```

#### Tasks Page
```
Layout:
┌─────────────────────────────────────┐
│  Tasks Header                       │
│  Title + New Task + View Toggle     │
├─────────────────────────────────────┤
│  [List View] or [Calendar View]     │
│                                     │
│  List:                              │
│  ┌──────────────────────────────┐  │
│  │ Task Item (checkbox, title,  │  │
│  │ due date, priority, assignee)│  │
│  └──────────────────────────────┘  │
│                                     │
│  Calendar:                          │
│  ┌──────────────────────────────┐  │
│  │  Month/Week/Day View         │  │
│  │  Tasks as events             │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

### 6.3 Responsive Design
```
Breakpoints:
- Mobile: < 640px (single column, hamburger menu)
- Tablet: 640px - 1024px (2 columns, collapsible sidebar)
- Desktop: > 1024px (full layout)

Mobile Optimizations:
- Bottom navigation bar
- Swipe actions on cards
- Simplified forms (step-by-step)
- Touch-friendly buttons (min 44px)
```

---

## 🔐 РАЗДЕЛ 7: БЕЗОПАСНОСТЬ

### 7.1 Аутентификация и авторизация
```
✓ JWT токены (access: 15min, refresh: 7days)
✓ HttpOnly cookies для refresh token
✓ HTTPS только (production)
✓ Password hashing (bcrypt, cost: 10)
✓ Rate limiting (100 req/15min per IP)
✓ CORS настройки (whitelist domains)
✓ Helmet.js security headers
```

### 7.2 Защита данных
```
✓ Input validation (class-validator)
✓ SQL injection prevention (Prisma ORM)
✓ XSS protection (sanitize inputs)
✓ CSRF protection (tokens)
✓ Data encryption at rest (PostgreSQL TDE)
✓ PII masking в логах
✓ Audit log всех изменений
```

### 7.3 Ролевая модель (RBAC)
```typescript
Permissions {
  admin: [
    'users:*',
    'debtors:*',
    'contracts:*',
    'tasks:*',
    'analytics:*',
    'settings:*'
  ],
  manager: [
    'users:read',
    'debtors:*',
    'contracts:*',
    'tasks:*',
    'analytics:read'
  ],
  collector: [
    'debtors:read',
    'contracts:read',
    'tasks:read',
    'tasks:update:self',
    'interactions:create',
    'ptp:create'
  ],
  viewer: [
    'debtors:read',
    'contracts:read',
    'analytics:read'
  ]
}
```

---

## 🚀 РАЗДЕЛ 8: ПЛАН РАЗРАБОТКИ (SPRINTS)

### Sprint 0: Setup (Week 1)
```
□ Инициализация проекта
□ Настройка Docker Compose
□ Prisma schema + миграции
□ Базовая структура NestJS + Next.js
□ CI/CD pipeline (GitHub Actions)
□ ESLint + Prettier настройка
□ Environment variables (.env)
```

### Sprint 1: Auth Core (Week 2)
```
□ User entity + migrations
□ Register/Login endpoints
□ JWT strategy
□ Guards & decorators
□ Frontend auth pages
□ Protected routes
□ User profile page
```

### Sprint 2: Debtors Module (Week 3-4)
```
□ Debtor CRUD
□ Contract CRUD
□ Import CSV/Excel
□ Search & filters
□ Pagination
□ History tracking
□ Frontend debtor list
□ Debtor detail page
```

### Sprint 3: Pipeline & Tasks (Week 5-6)
```
□ Pipeline stages
□ Drag-and-drop board
□ Task CRUD
□ Task calendar
□ Auto-task creation
□ Frontend kanban
□ Task management UI
```

### Sprint 4: Interactions & PTP (Week 7-8)
```
□ Interaction logging
□ PTP management
□ Payment tracking
□ Scripts management
□ Frontend interaction log
□ PTP forms
```

### Sprint 5: Analytics & Reports (Week 9-10)
```
□ Dashboard metrics
□ Collection Rate calc
□ PTP Fulfillment calc
□ Charts & graphs
□ Export to Excel
□ Frontend dashboard
```

### Sprint 6: Polish & Deploy (Week 11-12)
```
□ Notifications system
□ Email integration
□ Bug fixes
□ Performance optimization
□ Security audit
□ Documentation
□ Production deployment
□ User training
```

---

## ✅ РАЗДЕЛ 9: КРИТЕРИИ ПРИЁМКИ (ACCEPTANCE CRITERIA)

### Общие критерии
```
✓ Все API endpoints возвращают корректные статус коды
✓ Валидация данных на client & server side
✓ Обработка ошибок (try/catch, error boundaries)
✓ Loading states для всех async операций
✓ Responsive design (mobile, tablet, desktop)
✓ Cross-browser compatibility (Chrome, Firefox, Safari)
✓ No console errors/warnings
✓ TypeScript strict mode (no any)
✓ Code coverage > 70% (tests)
```

### Функциональные критерии
```
✓ Регистрация/авторизация работает
✓ CRUD операции для всех сущностей
✓ Импорт 10,000 записей < 30 секунд
✓ Поиск возвращает результаты < 500ms
✓ Drag-and-drop работает без лагов
✓ Уведомления приходят вовремя
✓ Отчёты экспортируются корректно
✓ Роли ограничивают доступ правильно
✓ Данные не теряются при обновлении
✓ Offline mode (graceful degradation)
```

### Performance критерии
```
✓ Lighthouse score > 90 (Performance)
✓ First Contentful Paint < 1.5s
✓ Time to Interactive < 3.5s
✓ API response time < 200ms (p95)
✓ Database queries < 100ms (p95)
✓ Bundle size < 500KB (gzipped)
✓ No memory leaks (heap snapshots)
```

---

## 📝 РАЗДЕЛ 10: ДОКУМЕНТАЦИЯ

### Обязательная документация
```
✓ README.md (project overview, setup)
✓ API.md (Swagger/OpenAPI auto-generated)
✓ ARCHITECTURE.md (system design)
✓ DEPLOYMENT.md (production setup)
✓ .env.example (environment variables)
✓ CONTRIBUTING.md (development guide)
✓ CHANGELOG.md (version history)
```

### Inline документация
```
✓ JSDoc comments для всех функций
✓ TypeScript interfaces/types
✓ Code comments для complex logic
✓ TODO/FIXME markers
```

---

## 🧪 РАЗДЕЛ 11: ТЕСТИРОВАНИЕ

### Unit Tests
```
✓ Services (business logic)
✓ Controllers (request handling)
✓ Utils/helpers
✓ Validators
✓ Coverage: > 80%
```

### Integration Tests
```
✓ API endpoints (Supertest)
✓ Database operations
✓ Authentication flow
✓ File uploads
```

### E2E Tests
```
✓ User registration → login
✓ Create debtor → assign → complete
✓ Pipeline movement
✓ Task creation → completion
✓ PTP → payment flow
```

### Tools
```
Backend: Jest + Supertest
Frontend: Vitest + React Testing Library
E2E: Playwright or Cypress
```

---

## 📦 РАЗДЕЛ 12: DEPLOYMENT

### Development
```yaml
Docker Compose:
  - PostgreSQL (local volume)
  - Redis (local volume)
  - API (hot reload)
  - Web (hot reload)
  - pgAdmin (optional)
```

### Production
```yaml
Infrastructure:
  - VPS/VPS (Ubuntu 22.04)
  - Docker + Docker Compose
  - Nginx (reverse proxy + SSL)
  - Let's Encrypt (certificates)
  - PM2 (process manager)
  - Backup scripts (daily)
  
Monitoring:
  - PM2 logs
  - Uptime monitoring (UptimeRobot)
  - Error tracking (Sentry - optional)
```

### CI/CD Pipeline
```yaml
GitHub Actions:
  on: push to main
  jobs:
    - lint (ESLint)
    - test (Jest/Vitest)
    - build (Docker images)
    - deploy (SSH to server)
```

---

## 🎯 РАЗДЕЛ 13: MVP SCOPE (ЧТО ВХОДИТ)

### Входит в MVP (Must Have)
```
✅ Auth (login, register, JWT)
✅ Debtors (CRUD, import)
✅ Contracts (CRUD, link to debtor)
✅ Pipeline (kanban, stages)
✅ Tasks (CRUD, calendar)
✅ Interactions (logging)
✅ PTP (create, track)
✅ Payments (manual entry)
✅ Analytics (basic dashboard)
✅ Roles (4 roles: admin, manager, collector, viewer)
```

### Не входит в MVP (Post-MVP)
```
⏸️ Mobile app (React Native)
⏸️ Advanced analytics (BI tools)
⏸️ SMS/WhatsApp integration
⏸️ Email campaigns
⏸️ Document generation (PDF contracts)
⏸️ Payment gateway integration
⏸️ Multi-language (i18n)
⏸️ Marketplace modules
⏸️ AI features (predictions, recommendations)
⏸️ Advanced reporting (custom queries)
```

---

## 📋 РАЗДЕЛ 14: CHECKLIST ДЛЯ LOVABLE

### Перед началом генерации кода
```
□ Скопировать этот документ в Lovable
□ Указать: "Используй Planning Mode"
□ Подтвердить технологический стек
□ Указать приоритеты модулей
□ Определить MVP scope
□ Утвердить Prisma schema
□ Согласовать UI/UX требования
```

### В процессе разработки
```
□ Генерировать код модуль за модулем
□ Проверять TypeScript types
□ Запускать lint & test после каждого модуля
□ Обновлять документацию
□ Коммитить в Git после каждой фичи
□ Проверять Docker build
```

### После завершения
```
□ Запустить полный test suite
□ Проверить production build
□ Протестировать на staging
□ Провести security audit
□ Подготовить deployment
□ Создать user documentation
```

---

## 🔗 РАЗДЕЛ 15: ПОЛЕЗНЫЕ ССЫЛКИ

### Документация
```
- NestJS: https://docs.nestjs.com
- Next.js: https://nextjs.org/docs
- Prisma: https://www.prisma.io/docs
- shadcn/ui: https://ui.shadcn.com
- Tailwind CSS: https://tailwindcss.com/docs
```

### Tools
```
- Cursor IDE: https://cursor.sh
- Docker: https://www.docker.com
- PostgreSQL: https://www.postgresql.org/docs
- Redis: https://redis.io/docs
```

---

## 📞 КОНТАКТЫ И ПОДДЕРЖКА

Если в процессе разработки возникают вопросы:
```
1. Проверить документацию (этот файл)
2. Свериться с Prisma schema
3. Проверить API endpoints в Swagger
4. Посмотреть примеры в /docs/examples
5. Обратиться к команде/заказчику
```

---

**ВЕРСИЯ ДОКУМЕНТА:** 1.0  
**ДАТА СОЗДАНИЯ:** 26.05.2026  
**СТАТУС:** Approved for Development  
---