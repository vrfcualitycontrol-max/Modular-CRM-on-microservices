# История изменений (CHANGELOG.md)

Все изменения в проекте Soft Collection CRM документируются в этом файле.

## [1.1.0] — 2026-07-16

### Добавлено
- **Покрытие тестами (Этап 5)**:
  - Созданы новые unit-тесты для сервисов `users-service`, `tasks-service`, `interactions-service`, `analytics-service` и `notifications-service`.
  - Расширены существующие unit-тесты для `auth-service`, `debtors-service`, `pipeline-service` и `ptp-service`.
  - Разработаны компонентные тесты фронтенда для страниц `DashboardPage`, `DebtorDetailPage` и `ContractsPage` с использованием Vitest и JSDOM.
- **Инфраструктура и безопасность (Этап 6)**:
  - Заменен небезопасный `$queryRawUnsafe` на `$queryRaw` в `analytics-service`.
  - Установлены пороги покрытия тестами (минимум 50%) для всех бэкенд-сервисов (`package.json`) и фронтенда (`vitest.config.ts`).
  - Обновлен CI/CD-пайплайн `.github/workflows/ci.yml` для автоматического сбора покрытия и проверки порогов.
- **Документация**:
  - В `README.md` добавлены инструкции по наполнению баз данных тестовыми данными (Seed-скрипты) и описана разница между Dev и Production конфигурациями.

### Исправлено
- Исправлен критический баг с именами полей KPI при экспорте Excel-отчетов в `analytics-service`.
- Налажено корректное сидирование БД в сервисах авторизации и Kanban-воронки.

## [1.0.0] — 2026-06-19

### Добавлено
- **Микросервисная архитектура**: Разделение проекта на 9 NestJS-микросервисов (`auth`, `users`, `debtors`, `pipeline`, `tasks`, `interactions`, `ptp`, `analytics`, `notifications`) с независимыми схемами БД.
- **Инфраструктура контейнеризации**: Файл `docker-compose.yml` для автоматического развертывания баз данных PostgreSQL, Redis, NATS JetStream и всех сервисов.
- **API Gateway**: Настроен Nginx в качестве единой точки входа на порту 8080 для маршрутизации запросов к сервисам и защиты.
- **Слой реального времени**: Реализована шина сообщений NATS JetStream для асинхронного взаимодействия микросервисов (события `debtor.created`, `ptp.broken`, `payment.received`, `pipeline.moved`).
- **Фронтенд SPA**: Адаптивный веб-интерфейс на React + Vite + shadcn/ui с поддержкой темной темы, Drag-and-Drop Kanban-доской, журналом задач, отчетами KPI и WebSocket уведомлениями в реальном времени.
- **Покрытие тестами (Фаза 6)**:
  - Unit-тесты для бэкенд сервисов (`auth`, `debtors`, `pipeline`, `ptp`) на Jest.
  - Unit/компонентные тесты фронтенда (`useAuth`, `LoginPage`, `DebtorsPage`) на Vitest + React Testing Library + JSDOM.
- **Документация**: Подготовлены `README.md`, `MASTER_PLAN.md`, `CONTRIBUTING.md`, `.env.example` и настроены Swagger docs (`/docs`) в каждом сервисе.
