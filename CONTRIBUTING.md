# Инструкция по разработке (CONTRIBUTING.md)

Добро пожаловать в проект **Soft Collection CRM**! Мы рады вашей помощи в улучшении системы. Пожалуйста, ознакомьтесь с приведенными ниже правилами и рекомендациями по разработке.

## 🛠️ Окружение и стек

- **Backend:** NestJS + Prisma ORM + TypeScript
- **Database:** PostgreSQL 16 (схемы изолированы по микросервисам)
- **Message Bus:** NATS JetStream
- **Cache & Queue:** Redis + BullMQ
- **Frontend:** React + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui

## 🚀 Начало работы

1. Сделайте форк репозитория и клонируйте его:
   ```bash
   git clone https://github.com/vrfcualitycontrol-max/Modular-CRM-on-microservices.git
   cd Modular-CRM-on-microservices
   ```
2. Скопируйте `.env.example` в `.env` и настройте локальные переменные:
   ```bash
   cp .env.example .env
   ```
3. Запустите инфраструктурные контейнеры (БД, Redis, NATS):
   ```bash
   docker compose up -d postgres redis nats
   ```
4. Выполните миграции баз данных во всех сервисах при внесении изменений в Prisma schema:
   ```bash
   npx prisma migrate dev
   ```

## 📐 Стандарты кодирования

### TypeScript и качество кода
Мы придерживаемся строгого режима TypeScript. Избегайте использования типа `any` везде, где это возможно.
Каждый микросервис и фронтенд настроены с помощью ESLint и Prettier:
- Запуск линтера бэкенда: `npm run lint` внутри папки сервиса
- Запуск линтера фронтенда: `npx eslint src/ --report-unused-disable-directives` внутри папки `frontend`

### Правила коммитов
Мы используем стандарт **Conventional Commits** для оформления коммитов:
- `feat: ...` — новый функционал
- `fix: ...` — исправление багов
- `docs: ...` — документация
- `style: ...` — форматирование, стили
- `refactor: ...` — рефакторинг кода
- `test: ...` — добавление или изменение тестов
- `chore: ...` — вспомогательные задачи, конфигурации

## 🧪 Тестирование

Все новые фичи должны быть покрыты тестами:
- **Backend тесты:** Пишите Jest тесты (файлы `.spec.ts`). Целевое покрытие — не менее 70%.
- **Frontend тесты:** Пишите тесты с использованием Vitest и React Testing Library. Целевое покрытие — не менее 60%.

Перед созданием Pull Request убедитесь, что все тесты проходят успешно!
