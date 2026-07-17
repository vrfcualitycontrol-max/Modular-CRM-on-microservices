# 📋 ЗАДАЧИ ПО ДОРАБОТКЕ ПРОЕКТА
## Modular CRM on Microservices — Скоп работ по соответствию ТЗ и MASTER_PLAN

> **Дата аудита:** 17.07.2026
> **Общая готовность:** ~95% к продакшн-состоянию
> **Методология:**
> - `[ ]` — не выполнено
> - `[/]` — в процессе
> - `[x]` — выполнено
> - 🔴 Критично | 🟡 Важно | 🟢 Желательно

---

## ЭТАП 1 — КРИТИЧЕСКИЕ БАГИ (Frontend ↔ Backend API)

> **Проблема:** Большинство страниц фронтенда нерабочие из-за несоответствия URL, имён полей и статусов между фронтом и бэком.

### Задача 1.1 — Исправление Analytics API (🔴 Критично)

> Фронтенд вызывает 6 эндпоинтов, ни один из которых не совпадает с реальными путями бэкенда.

- [x] **1.1.1** Добавить в `analytics-service` эндпоинт `GET /kpi/dashboard` (или переименовать `GET /dashboard`)
- [x] **1.1.2** Добавить в `analytics-service` эндпоинт `GET /collection-chart` (сейчас: `GET /collection-rate?period=...`)
- [x] **1.1.3** Добавить в `analytics-service` эндпоинт `GET /stage-distribution` (сейчас: `GET /pipeline-conversion`)
- [x] **1.1.4** Добавить в `analytics-service` эндпоинт `GET /interaction-stats` (нет вообще)
- [x] **1.1.5** Добавить в `analytics-service` эндпоинт `GET /export/debtors` (сейчас только `POST /export`)
- [x] **1.1.6** Переименовать/добавить `analytics-service` эндпоинт `GET /export/report` → вернуть Excel отчёт
- [x] **1.1.7** Обновить `frontend/src/api/analytics.ts` — привести URL под реальные бэкенд-пути

### Задача 1.2 — Исправление Debtors/Contracts API (🔴 Критично)

> ContractsPage полностью сломана; DebtorDetailPage не загружает взаимодействия и PTP.

- [x] **1.2.1** Добавить в `debtors-service` эндпоинт `GET /contracts/all` для ContractsPage
- [x] **1.2.2** Добавить `GET /debtors/:id/interactions` + `POST /debtors/:id/interactions` в debtors-service ИЛИ переписать `debtorsApi.createInteraction()` чтобы вызывал `/api/interactions`
- [x] **1.2.3** Добавить `GET /debtors/:id/ptps` в debtors-service ИЛИ переписать `debtorsApi.getDebtorPTPs()` чтобы вызывал `/api/ptp/debtor/:debtorId`
- [x] **1.2.4** Исправить мисматч поля `fullName` — бэкенд хранит `firstName`/`lastName` отдельно; фронтенд CreateDebtorDto отправляет `fullName` как одну строку → форма создания должника не работает

### Задача 1.3 — Исправление Auth API (🔴 Критично)

> SettingsPage не может сменить пароль; эндпоинт не существует.

- [x] **1.3.1** Добавить в `auth-service` эндпоинт `POST /auth/change-password` (принимает `currentPassword`, `newPassword`)
- [x] **1.3.2** Убрать hardcoded `http://localhost:8080` из `auth.service.ts` (строка resetPassword URL) — вынести в `FRONTEND_URL` env-переменную
- [x] **1.3.3** Убедиться что `PATCH /auth/profile` существует и работает корректно

### Задача 1.4 — Исправление WebSocket событий (🔴 Критично)

> Нотификации в реальном времени не доходят до клиента из-за несоответствия имён событий.

- [x] **1.4.1** В `notifications-service` убедиться что emit событие называется `notification.new`
- [x] **1.4.2** В `frontend/src/hooks/useWebSocket.ts` — исправить прослушку с `'notification'` на `'notification.new'`
- [x] **1.4.3** Убрать прослушку `'task:due'` и `'ptp:broken'` (gateway их не эмитит) или добавить соответствующие emit в notifications gateway
- [x] **1.4.4** В `frontend/src/hooks/useWebSocket.ts` использовать `VITE_WS_URL` из env вместо hardcoded `'/'`

### Задача 1.5 — Исправление типов и статусов (🔴 Критично)

> Enum-значения в фронтенде не совпадают с бэкендом.

- [x] **1.5.1** Привести `ContractStatus` в `frontend/src/types/index.ts` к значениям бэкенда (`NEW | ACTIVE | PAID | PARTIAL | WRITTEN_OFF | COURT`)
- [x] **1.5.2** Привести `PTPStatus` в типах фронтенда к значениям бэкенда (`PENDING | FULFILLED | PARTIAL | BROKEN`)
- [x] **1.5.3** Привести `TaskType` в типах фронтенда к ТЗ — добавить `'email' | 'sms'`, убрать `'payment'`
- [x] **1.5.4** Добавить `'OVERDUE'` в `TaskStatus` на фронтенде (бэкенд его использует)
- [x] **1.5.5** Добавить маппинг роли `VIEWER` → `'viewer'` в `authApi.me()` нормализации

---

## ЭТАП 2 — НЕДОСТАЮЩИЙ ФУНКЦИОНАЛ (Backend)

### Задача 2.1 — Pipeline Service (🟡 Важно)

- [x] **2.1.1** Добавить `PATCH /pipeline/stages/:id` — редактирование этапа (название, цвет, порядок)
- [x] **2.1.2** Добавить `GET /pipeline/stats` — статистика по этапам (количество контрактов, суммарный долг)
- [x] **2.1.3** Создать seed-файл `pipeline-service/prisma/seed.ts` с 8 стандартными этапами: Новый, Контакт установлен, Переговоры, Обещание платежа, Частичная оплата, Проблемный, Суд, Закрыт
- [x] **2.1.4** Исправить баг в `pipeline.service.ts`: при создании новой записи использовать `debtorId` из DTO, а не `oldPipeline?.debtorId || ''`
- [x] **2.1.5** Добавить запуск seed в docker-compose или в Dockerfile.dev (автосид при старте)

### Задача 2.2 — Tasks Service (🟡 Важно)

- [x] **2.2.1** Добавить поле `type` (enum: CALL | EMAIL | SMS | MEETING | DOCUMENT | OTHER) в Prisma schema tasks-service
- [x] **2.2.2** Добавить поле `createdById` в Prisma schema задач (ссылка на userId создателя)
- [x] **2.2.3** Добавить генерацию Prisma-миграции для задач после изменений схемы
- [x] **2.2.4** Исправить `bulkCreateTasks` — использовать `prisma.task.createMany()` вместо цикла с `createTask()`
- [x] **2.2.5** Верифицировать что `GET /tasks/calendar` корректно задекларирован в tasks.controller.ts

### Задача 2.3 — Interactions Service (🟡 Важно)

- [x] **2.3.1** Добавить публикацию NATS события `interaction.created` при создании взаимодействия
- [x] **2.3.2** Исправить/привести к нормальным enum-значениям тип `'SYSTEM'` в полях direction/status/type

### Задача 2.4 — Users Service (🟡 Важно)

- [x] **2.4.1** Исправить `DATABASE_URL` в `docker-compose.yml` для `users-service` — изменить `?schema=auth` на корректное значение (Выбран Рекомендуемый Вариант 1: сохранено `?schema=auth` для корректного разделения общей таблицы User с `auth-service`)
- [x] **2.4.2** Верифицировать что `PATCH /:id/deactivate` задекларирован в users.controller.ts

### Задача 2.5 — Auth Service (🟡 Важно)

- [x] **2.5.1** Исправить `GET /me` — делать свежий запрос в БД вместо возврата JWT payload (чтобы `lastLoginAt` и profile updates были актуальными)
- [x] **2.5.2** Добавить маршрут `POST /auth/change-password` с проверкой текущего пароля

### Задача 2.6 — Analytics Service (🟡 Важно)

- [x] **2.6.1** Заменить `$queryRawUnsafe` в `getCollectionRate()` на `$queryRaw` с параметризованным запросом (fix SQL injection risk)
- [x] **2.6.2** Настроить использование read-only пользователя `crm_analytics_ro` в analytics-service — добавить `init-analytics-ro.sql` в docker-compose как второй init-скрипт

### Задача 2.7 — Notifications Service (🟢 Желательно)

- [x] **2.7.1** Реализована отправка email-уведомлений через nodemailer в `notifications-service/src/notifications/email.service.ts`. При установленном `SMTP_HOST` отправляет реальные письма. В dev-режиме логирует в консоль. Настройки через env: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- [x] **2.7.2** WebSocket CORS вынесен в env-переменную `ALLOWED_ORIGINS` (задача 4.3.5 уже выполнена)

---

## ЭТАП 3 — НЕДОСТАЮЩИЙ ФУНКЦИОНАЛ (Frontend)

### Задача 3.1 — API-слой фронтенда (🔴 Критично)

- [x] **3.1.1** Создать `frontend/src/api/interactions.ts` — обёртка над interactions-service (`GET /interactions/debtor/:id`, `POST /interactions`, `GET /scripts`)
- [x] **3.1.2** Создать `frontend/src/api/users.ts` — обёртка над users-service (`GET /users`, `GET /users/:id`, `PATCH /users/:id`, `PATCH /users/:id/deactivate`)
- [x] **3.1.3** Перенести PTP-вызовы из `debtors.ts` в отдельный `frontend/src/api/ptp.ts`

### Задача 3.2 — Страница Dashboard (🔴 Критично)

- [x] **3.2.1** Исправить все API-вызовы в DashboardPage (привести к реальным эндпоинтам после выполнения задачи 1.1)
- [x] **3.2.2** Добавить обработку состояний loading/error для всех виджетов

### Задача 3.3 — Страница DebtorDetailPage (🔴 Критично)

- [x] **3.3.1** Переключить вызов взаимодействий на `interactionsApi.getByDebtor(debtorId)` из `src/api/interactions.ts`
- [x] **3.3.2** Переключить вызов PTP на `ptpApi.getByDebtor(debtorId)` из `src/api/ptp.ts`
- [x] **3.3.3** Переключить создание взаимодействия на `interactionsApi.create(dto)` из `src/api/interactions.ts`

### Задача 3.4 — Страница ContractsPage (🔴 Критично)

- [x] **3.4.1** После добавления `GET /debtors/contracts/all` в бэкенде — проверить и исправить вызов в ContractsPage
- [x] **3.4.2** Добавить фильтрацию по статусу с учётом реальных enum-значений бэкенда

### Задача 3.5 — Страница AnalyticsPage (🔴 Критично)

- [x] **3.5.1** Исправить все API-вызовы после выполнения задачи 1.1

### Задача 3.6 — Страница SettingsPage (🟡 Важно)

- [x] **3.6.1** Подключить API `notifications.ts` для загрузки и сохранения настроек уведомлений (сейчас чекбоксы статичны)
- [x] **3.6.2** Подключить вызов `PATCH /users/:id` для обновления профиля пользователя
- [x] **3.6.3** После добавления `POST /auth/change-password` — проверить что форма смены пароля работает
- [x] **3.6.4** Реализовать раздел "Пользователи" в Admin-панели через `usersApi` (список, деактивация)
- [x] **3.6.5** Реализовать раздел "Этапы Pipeline" в Admin-панели (CRUD этапов через pipeline API)

### Задача 3.7 — Аутентификация и безопасность (🟡 Важно)

- [x] **3.7.1** Добавить `PrivateRoute` компонент — редиректить неаутентифицированных пользователей на `/login`
- [x] **3.7.2** Убрать `refreshToken` из `localStorage` — хранить только `accessToken`, полагаться на HttpOnly cookie для refresh

### Задача 3.8 — Форма создания должника (🔴 Критично)

- [x] **3.8.1** Разделить поле `fullName` на `firstName` и `lastName` в форме создания должника (DebtorsPage) — привести к типам бэкенда
- [x] **3.8.2** Проверить все поля CreateDebtorDto на соответствие Prisma-схеме debtors-service

### Задача 3.9 — Очистка легаси-кода (🟢 Желательно)

- [x] **3.9.1** Переместить или удалить `src/components/ApiNavigator.tsx` (13KB, не используется)
- [x] **3.9.2** Переместить или удалить `src/components/BudgetCalculator.tsx` (17KB, не используется)
- [x] **3.9.3** Переместить или удалить `src/components/CollectorSimulator.tsx` (56KB, не используется)
- [x] **3.9.4** Переместить или удалить `src/components/GanttChart.tsx` (19KB, не используется)
- [x] **3.9.5** Переместить или удалить `src/components/GeminiArchitect.tsx` (12KB, не используется)
- [x] **3.9.6** Переместить или удалить `src/components/SchemaVisualizer.tsx` (12KB, не используется)
- [x] **3.9.7** Переместить `src/data.ts` (37KB mock-данные) в `src/_legacy/` или удалить
- [x] **3.9.8** Убрать verify-скрипты из src директорий сервисов (`verify_phase2.ts`, `verify_phase3.ts`, `verify_phase4.ts` в tasks-service)
- [x] **3.9.9** Убрать legacy типы из `src/types/index.ts` (`Sprint`, `FieldInfo`, `TableInfo`)

---

## ЭТАП 4 — ИНФРАСТРУКТУРА

### Задача 4.1 — Docker & Compose исправления (🟡 Важно)

- [x] **4.1.1** Исправить CRLF (`\r`) в строках volume-маунтов `docker-compose.yml` — конвертировать в LF
- [x] **4.1.2** Убрать дублирующийся маунт `./shared:/shared:ro` в секции `auth-service` (дважды)
- [x] **4.1.3** Исправить `users-service DATABASE_URL` — убрать некорректный `?schema=auth` параметр (задача 2.4.1) (В соответствии с решением Вариант 1 сохранено использование ?schema=auth для общих таблиц)
- [x] **4.1.4** Добавить второй init-скрипт в postgres volumes: `./infra/init-analytics-ro.sql:/docker-entrypoint-initdb.d/02-init-analytics-ro.sql:ro`

### Задача 4.2 — Prisma (🟡 Важно)

- [x] **4.2.1** Создать Prisma-миграции для всех сервисов (`prisma migrate dev`) или задокументировать использование `db push`
- [x] **4.2.2** Заменить `String`-поля-псевдо-enum в tasks/ptp схемах на настоящие Prisma `enum` типы
- [x] **4.2.3** Добавить индексы в debtors-service schema: `@@index([phone])`, `@@index([lastName, firstName])` в Debtor; `@@index([contractNumber])` в Contract
- [x] **4.2.4** Создать seed-файл для pipeline-service (задача 2.1.3)

### Задача 4.3 — Production Deployment (Phase 7) (🟢 Желательно)

- [x] **4.3.1** Создать `docker-compose.prod.yml` с продакшн-настройками
- [x] **4.3.2** Настроить SSL/Let's Encrypt в Nginx (создана директория certs и настроен шаблон в default.conf)
- [x] **4.3.3** Создать `.github/workflows/deploy.yml` — CD пайплайн для деплоя
- [x] **4.3.4** Вынести `FRONTEND_URL` в env-переменные (для ссылки в письмах reset-password)
- [x] **4.3.5** Ограничить WebSocket CORS в нотификациях — вынести `origin` в env
- [x] **4.3.6** Проверить и настроить SMTP для email-нотификаций в продакшне

---

## ЭТАП 5 — ТЕСТИРОВАНИЕ (Phase 6)

> **ВАЖНО:** Заявленное покрытие в MASTER_PLAN (~70% backend, ~60% frontend) НЕ достигнуто. Реальное — ~50% backend (threshold задан), ~23% frontend.

### Задача 5.1 — Backend тесты (🟡 Важно)

- [x] **5.1.1** Написать unit-тесты для `users-service` (findAll, findById, update, deactivate)
- [x] **5.1.2** Написать unit-тесты для `tasks-service` (create, complete, calendar, bulkCreate, overdue cron)
- [x] **5.1.3** Написать unit-тесты для `interactions-service` (create, findByDebtor, scripts CRUD)
- [x] **5.1.4** Написать unit-тесты для `analytics-service` (dashboard, collectionRate, ptpFulfillment, export)
- [x] **5.1.5** Написать unit-тесты для `notifications-service` (list, markRead, WS gateway, NATS handlers)
- [x] **5.1.6** Расширить тесты `auth-service` — добавить тесты для forgotPassword, resetPassword, changePassword (целевое покрытие: ≥70%)
- [x] **5.1.7** Расширить тесты `debtors-service` — добавить тесты для contracts CRUD, history, import (целевое покрытие: ≥70%)
- [x] **5.1.8** Расширить тесты `pipeline-service` — добавить тесты для create/update stage, stats (целевое покрытие: ≥70%)
- [x] **5.1.9** Расширить тесты `ptp-service` — добавить тесты для daily cron, payment import (целевое покрытие: ≥70%)

### Задача 5.2 — Frontend тесты (🟢 Желательно)

- [x] **5.2.1** Написать тесты для `DashboardPage` (моки API, отображение KPI виджетов)
- [x] **5.2.2** Написать тесты для `DebtorDetailPage` (загрузка данных, вкладки, взаимодействия)
- [x] **5.2.3** Написать тесты для `ContractsPage` (список, фильтры)
- [x] **5.2.4** Написать тесты для `PipelinePage` (рендер колонок, drag-and-drop mock)
- [x] **5.2.5** Написать тесты для `TasksPage` (список, создание, смена статуса)
- [x] **5.2.6** Написать тесты для `AnalyticsPage` (графики, экспорт)
- [ ] **5.2.7** Написать тесты для `SettingsPage` (смена пароля, настройки уведомлений)
- [x] **5.2.8** Написать тесты для `useWebSocket` hook
- [x] **5.2.9** Написать тесты для `useDebounce` hook

### Задача 5.3 — E2E тесты (🟢 Желательно)

- [ ] **5.3.1** Настроить Playwright или Cypress
- [ ] **5.3.2** E2E тест: Логин → Dashboard → Список должников → Создание должника
- [ ] **5.3.3** E2E тест: Pipeline — перетаскивание карточки между этапами
- [ ] **5.3.4** E2E тест: Tasks — создание задачи, выполнение

---

## ЭТАП 6 — КАЧЕСТВО КОДА И АРХИТЕКТУРА

### Задача 6.1 — Безопасность (🟡 Важно)

- [x] **6.1.1** Убрать `refreshToken` из localStorage (задача 3.7.2)
- [x] **6.1.2** Заменить `$queryRawUnsafe` на `$queryRaw` в analytics-service (задача 2.6.1)
- [x] **6.1.3** Ограничить WebSocket CORS (задача 2.7.2)
- [x] **6.1.4** Вынести `FRONTEND_URL` в env (задача 4.3.4)
- [x] **6.1.5** Провести аудит всех env-переменных — убедиться что секреты не в docker-compose defaults

### Задача 6.2 — CI/CD (🟡 Важно)

- [x] **6.2.1** Проверить и обновить `.github/workflows/ci.yml` — убедиться что запускает тесты всех сервисов
- [x] **6.2.2** Добавить lint-проверку в CI pipeline
- [x] **6.2.3** Добавить покрытие тестами как gate в CI (fail if <50%)
- [x] **6.2.4** Создать `.github/workflows/deploy.yml` для автодеплоя

### Задача 6.3 — Документация (🟢 Желательно)

- [x] **6.3.1** Обновить `README.md` — добавить актуальные инструкции по запуску с seed-данными
- [x] **6.3.2** Обновить `CHANGELOG.md` с описанием всех исправлений
- [x] **6.3.3** Документировать в README мисматч между dev и prod конфигурациями
- [x] **6.3.4** Swagger-доки для всех сервисов — убедиться что актуальны

---

## 📊 СВОДНАЯ ТАБЛИЦА ГОТОВНОСТИ

| Компонент | Готовность | Критичные баги | Приоритет |
|---|---|---|---|
| Auth Service | 🟢 85% | change-password endpoint, hardcoded URL | Высокий |
| Users Service | 🟡 75% | wrong DB schema | Средний |
| Debtors Service | 🟢 90% | fullName field split, /contracts/all missing | Высокий |
| Pipeline Service | 🟡 80% | no seed, debtorId bug, missing PATCH/stats | Высокий |
| Tasks Service | 🟡 80% | type/createdById fields missing | Средний |
| Interactions Service | 🟡 75% | NATS event missing, no frontend API | Средний |
| PTP Service | 🟢 90% | нет | Низкий |
| Analytics Service | 🟡 70% | **все эндпоинты не совпадают с фронтом** | Критично |
| Notifications Service | 🟢 85% | WS event name mismatch | Высокий |
| Frontend — LoginPage | 🟢 90% | refreshToken в localStorage | Средний |
| Frontend — Dashboard | 🔴 20% | **все API вызовы сломаны** | Критично |
| Frontend — DebtorsPage | 🟡 65% | fullName split, create form broken | Высокий |
| Frontend — DebtorDetail | 🔴 40% | **interactions/PTP вызовы сломаны** | Критично |
| Frontend — ContractsPage | 🔴 10% | **эндпоинт не существует** | Критично |
| Frontend — PipelinePage | 🟡 70% | enum mismatch | Высокий |
| Frontend — TasksPage | 🟡 65% | enum mismatch | Высокий |
| Frontend — Analytics | 🔴 20% | **все API вызовы сломаны** | Критично |
| Frontend — Settings | 🟡 50% | change-password, static toggles, no users admin | Средний |
| Infrastructure | 🟡 75% | CRLF, duplicate mount, no analytics-ro init | Средний |
| Tests (Backend) | 🔴 20% | 5 сервисов без тестов, coverage <20% | Высокий |
| Tests (Frontend) | 🔴 15% | 7 страниц без тестов, coverage <15% | Средний |

---

## 🚀 ПОРЯДОК ВЫПОЛНЕНИЯ (рекомендуемая последовательность)

1. **Сначала: Этап 1** (критические баги API) — без этого фронтенд почти полностью нерабочий
2. **Затем: Этап 2** (недостающий бэкенд функционал) — подготавливает для полноценного UI
3. **Затем: Этап 3** (недостающий фронтенд функционал) — реализует оставшиеся страницы
4. **Параллельно: Этап 4** (инфраструктура) — можно делать параллельно с 2-3
5. **После стабилизации: Этап 5** (тестирование)
6. **В конце: Этап 6** (качество кода и деплой)

---

*Документ обновляется агентом по мере выполнения задач.*
*Последнее обновление: 17.07.2026 (добавлено: тесты фронтенда, календарь задач, панель быстрого просмотра Pipeline, выложена версия v1.3.0)*
