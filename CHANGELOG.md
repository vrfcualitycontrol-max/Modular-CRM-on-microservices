# История изменений (CHANGELOG.md)

Все изменения в проекте Soft Collection CRM документируются в этом файле.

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
