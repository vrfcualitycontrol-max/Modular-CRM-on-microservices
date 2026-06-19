import { Sprint, TableInfo, ModuleInfo, ClientData, KanbanStage } from './types';

export const SPRINTS_DATA: Sprint[] = [
  {
    id: 0,
    name: 'Sprint 0',
    title: 'Setup & Infrastructure',
    durationWeeks: 1,
    priority: 'P0',
    description: 'Инициализация проекта, базовая инфраструктура, Docker и первичные настройки линтеров и CI/CD.',
    status: 'completed',
    progress: 100,
    tasks: [
      'Инициализация backend-репозитория и NestJS структуры',
      'Настройка Docker Compose для PostgreSQL 15 и Redis 7',
      'Определение Prisma Schema и накат первого патча миграций',
      'Настройка линтеров (ESLint, Prettier) и Git Hooks (Husky)',
      'Настройка пайплайна непрерывной интеграции (GitHub Actions)',
      'Создание базовой структуры папок на Frontend (Vite + React)',
      'Настройка переменных окружения (.env.example)'
    ]
  },
  {
    id: 1,
    name: 'Sprint 1',
    title: 'Auth Core & User Management',
    durationWeeks: 1,
    priority: 'P0',
    description: 'Разработка ядра аутентификации пользователей, ролевой модели RBAC и сессионных токенов.',
    status: 'current',
    progress: 40,
    tasks: [
      'Создание сущности User и модели RefreshToken в БД',
      'Реализация эндпоинтов авторизации (/register, /login, /logout, /refresh)',
      'Настройка JWT стратегии и кастомных декораторов управления доступом (@Roles())',
      'Написание авторизационных гвардов NestJS (AuthGuard, RolesGuard)',
      'Разработка клиентских страниц SignIn/SignUp в React',
      'Создание глобального стора (Zustand) для хранения состояния сессии',
      'Интеграция страницы личного кабинета / профиля пользователя'
    ]
  },
  {
    id: 2,
    name: 'Sprint 2',
    title: 'Debtors & Contracts Module',
    durationWeeks: 2,
    priority: 'P0',
    description: 'Ядро клиентской базы: хранение карточек должников, их кредитных договоров и автоматический импорт Excel/CSV.',
    status: 'upcoming',
    progress: 0,
    tasks: [
      'Реализация CRUD для сущности Debtor',
      'Реализация CRUD для сущности Contract с привязкой к должнику',
      'Разработка сервиса парсинга и загрузки реестров XLSX / CSV (массовый импорт с валидацией)',
      'Оптимизация поиска по ФИО, телефону, ИНН и паспорту (PostgreSQL Full-Text Search)',
      'Написание логики отслеживания истории изменений (DebtorHistory)',
      'Frontend: разработка адаптивной таблицы реестра должников с пагинацией и мульти-фильтрами',
      'Разработка детальной карточки должника со вкладкой договоров и истории событий'
    ]
  },
  {
    id: 3,
    name: 'Sprint 3',
    title: 'Pipeline Screen & Tasks Management',
    durationWeeks: 2,
    priority: 'P0',
    description: 'Инструменты операционной деятельности: интерактивная Kanban-доска и система планирования задач.',
    status: 'upcoming',
    progress: 0,
    tasks: [
      'Создание PipelineStage и ContractPipeline сущностей в БД',
      'Эндпоинты для выгрузки воронки и drag-and-drop перемещения карточек договоров',
      'Реализация CRUD для задач (Task) с привязкой к должнику или договору',
      'Интеграция умного шедулера напоминаний (Task Calendar)',
      'Автоматическое создание системных задач при изменении этапа CRM',
      'Код-ревью и оптимизация drag-and-drop интерфейса на клиенте',
      'Добавление возможности комментирования задач (TaskComment)'
    ]
  },
  {
    id: 4,
    name: 'Sprint 4',
    title: 'Interactions & Promise-to-Pay (PTP)',
    durationWeeks: 2,
    priority: 'P0',
    description: 'Логирование звонков/встреч, утилиты сценариев разговора и фиксация обещаний о платежах (PTP).',
    status: 'upcoming',
    progress: 0,
    tasks: [
      'Архитектура сущностей Interaction для истории всех касаний (звонок, SMS, WhatsApp, письмо)',
      'Эндпоинты добавления интеракций и интеграция сценариев (Scripts)',
      'Создание сущности PTP (Promise to Pay) с контролем дедлайнов исполнения',
      'Написание фоновых воркеров контроля просроченных обещаний (broken PTP) в BullMQ / Cron',
      'Разработка карточки фиксации звонка с выбором исхода (quick outcomes)',
      'Формы планирования дат платежей (PTP) на фронтенде',
      'Каталог шаблонов скриптов разговора для операторов'
    ]
  },
  {
    id: 5,
    name: 'Sprint 5',
    title: 'Payments & Dashboard Analytics',
    durationWeeks: 2,
    priority: 'P1',
    description: 'Учёт платежей, интеграция с платежными реестрами банка, формулы KPI и графические отчеты в реальном времени.',
    status: 'upcoming',
    progress: 0,
    tasks: [
      'Разработка сущности Payment для связи транзакций с PTP и договорами',
      'Алгоритм автоматической увязки входящих банковских платежей с открытыми PTP',
      'Построение агрегационных SQL запросов для расчета KPI (Collection Rate, PTP Fulfillment)',
      'Реализация дашборда аналитики эффективности операторов со сравнением планов/фактов',
      'Аналитика старения портфеля (Overdue Aging Bucket)',
      'Интеграция библиотек графиков Recharts для визуализации воронки и потока сборов',
      'Сервис экспорта аналитических отчетов в формате Excel (xlsx/csv)'
    ]
  },
  {
    id: 6,
    name: 'Sprint 6',
    title: 'Polish, In-App Notifications & Deploy',
    durationWeeks: 2,
    priority: 'P2',
    description: 'Внедрение системы встроенных уведомлений, оптимизация SQL индексов, комплексный аудит безопасности и хостинг.',
    status: 'upcoming',
    progress: 0,
    tasks: [
      'Реализация In-App уведомлений в реальном времени (WebSockets / SSE)',
      'Интеграция Email/SMS шлюза для уведомлений должников о платежах',
      'Профилирование медленных запросов в БД PostgreSQL, добавление необходимых композитных индексов',
      'Comprehensive Security Audit: хеширование, валидация DTO, CSRF/XSS защита',
      'Подготовка продакшн сборки (bundled NestJS server, optimized SPA build)',
      'Развертывание системы на боевом VPS сервере (Nginx, Let\'s Encrypt SSL, PM2/Docker)',
      'Написание технической и пользовательской документации, проведение тренинга для операторов'
    ]
  }
];

export const SCHEMA_TABLES: TableInfo[] = [
  {
    name: 'User',
    description: 'Хранит учетные записи сотрудников системы (администраторы, менеджеры портефлей, коллекторы, аналитики).',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true, comment: 'Уникальный идентификатор сотрудника' },
      { name: 'email', type: 'String', isUnique: true, comment: 'Email адрес для авторизации' },
      { name: 'passwordHash', type: 'String', comment: 'Bcrypt хеш пароля' },
      { name: 'firstName', type: 'String', comment: 'Имя' },
      { name: 'lastName', type: 'String', comment: 'Фамилия' },
      { name: 'role', type: 'Role (Enum)', comment: '"admin", "manager", "collector", "viewer"' },
      { name: 'isActive', type: 'Boolean', comment: 'Флаг активного статуса аккаунта' },
      { name: 'createdAt', type: 'DateTime', comment: 'Время создания записи' },
      { name: 'updatedAt', type: 'DateTime', comment: 'Время последнего обновления записи' },
      { name: 'lastLoginAt', type: 'DateTime (nullable)', isNullable: true, comment: 'Время последнего входа в систему' }
    ]
  },
  {
    name: 'Debtor',
    description: 'Хранит персональные данные должников (физических или юридических лиц).',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true, comment: 'Идентификатор должника' },
      { name: 'firstName', type: 'String', comment: 'Имя' },
      { name: 'lastName', type: 'String', comment: 'Фамилия' },
      { name: 'middleName', type: 'String (nullable)', isNullable: true, comment: 'Отчество' },
      { name: 'phone', type: 'String (nullable)', isNullable: true, comment: 'Основной телефонный номер для связи' },
      { name: 'email', type: 'String (nullable)', isNullable: true, comment: 'Уникальный email должника' },
      { name: 'passportSeries', type: 'String (nullable)', isNullable: true, comment: 'Серия паспорта' },
      { name: 'passportNumber', type: 'String (nullable)', isNullable: true, comment: 'Номер паспорта' },
      { name: 'address', type: 'String (nullable)', isNullable: true, comment: 'Адрес регистрации / проживания' },
      { name: 'dateOfBirth', type: 'DateTime (nullable)', isNullable: true, comment: 'Дата рождения' },
      { name: 'createdAt', type: 'DateTime', comment: 'Заведено в системе' },
      { name: 'updatedAt', type: 'DateTime', comment: 'Обновлено в системе' },
      { name: 'createdBy', type: 'String (UUID)', isFk: true, fkTable: 'User', comment: 'Кто завел должника в систему' },
      { name: 'deletedAt', type: 'DateTime (nullable)', isNullable: true, comment: 'Дата мягкого удаления (Soft Delete)' }
    ]
  },
  {
    name: 'Contract',
    description: 'Отражает информацию о наличии кредитных договоров должников, суммах задолженностей и назначенных взыскателях.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true, comment: 'Идентификатор контракта' },
      { name: 'debtorId', type: 'String (UUID)', isFk: true, fkTable: 'Debtor', comment: 'Ссылка на должника' },
      { name: 'contractNumber', type: 'String', isUnique: true, comment: 'Номер договора' },
      { name: 'contractDate', type: 'DateTime', comment: 'Дата заключения договора' },
      { name: 'totalAmount', type: 'Decimal', comment: 'Исходное тело долга вместе с процентами' },
      { name: 'remainingAmount', type: 'Decimal', comment: 'Текущий непогашенный остаток' },
      { name: 'status', type: 'ContractStatus (Enum)', comment: '"active", "paid", "written_off", "court", "bankruptcy"' },
      { name: 'daysOverdue', type: 'Int', comment: 'Рассчитываемое количество дней просрочки' },
      { name: 'assignedTo', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'User', isNullable: true, comment: 'Закрепленный коллектор' },
      { name: 'createdAt', type: 'DateTime' },
      { name: 'updatedAt', type: 'DateTime' }
    ]
  },
  {
    name: 'PTP',
    description: 'Обещание оплаты (Promise to Pay). Фиксирует договоренности с должником о дате и сумме планируемого платежа.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true },
      { name: 'contractId', type: 'String (UUID)', isFk: true, fkTable: 'Contract' },
      { name: 'debtorId', type: 'String (UUID)', isFk: true, fkTable: 'Debtor' },
      { name: 'promisedAmount', type: 'Decimal', comment: 'Обещанная сумма платежа' },
      { name: 'promisedDate', type: 'DateTime', comment: 'Обещанная дата совершения платежа' },
      { name: 'paymentMethod', type: 'String (nullable)', isNullable: true, comment: 'Заявленный канал оплаты (например, Сбербанк Онлайн)' },
      { name: 'notes', type: 'String (nullable)', isNullable: true, comment: 'Комментарии взыскателя' },
      { name: 'status', type: 'PTPStatus (Enum)', comment: '"pending", "fulfilled", "broken", "partial"' },
      { name: 'createdBy', type: 'String (UUID)', isFk: true, fkTable: 'User', comment: 'Договорившийся оператор' },
      { name: 'createdAt', type: 'DateTime' },
      { name: 'fulfilledAt', type: 'DateTime (nullable)', isNullable: true },
      { name: 'actualAmount', type: 'Decimal (nullable)', isNullable: true, comment: 'Фактически поступившая сумма по данному PTP' }
    ]
  },
  {
    name: 'Payment',
    description: 'Фактические транзакции по счетам погашения. Поступают из интеграций с банками или вносятся вручную.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true },
      { name: 'contractId', type: 'String (UUID)', isFk: true, fkTable: 'Contract' },
      { name: 'debtorId', type: 'String (UUID)', isFk: true, fkTable: 'Debtor' },
      { name: 'ptpId', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'PTP', isNullable: true, comment: 'Связанное обещание оплаты (если есть)' },
      { name: 'amount', type: 'Decimal', comment: 'Величина внесенного платежа' },
      { name: 'paymentDate', type: 'DateTime', comment: 'Дата физического прохождения транзакции' },
      { name: 'paymentMethod', type: 'String', comment: 'Платежная система / Канал' },
      { name: 'transactionId', type: 'String (nullable)', isNullable: true, comment: 'Номер транзакции из АБС банка' },
      { name: 'source', type: 'String', comment: 'Типы: "manual", "api", "import", "bank_webhook"' },
      { name: 'createdBy', type: 'String (UUID)', isFk: true, fkTable: 'User' },
      { name: 'createdAt', type: 'DateTime' }
    ]
  },
  {
    name: 'Task',
    description: 'Задачи и напоминания в календаре для коллекторов.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true },
      { name: 'title', type: 'String', comment: 'Заголовок задачи (например, "Перезвонить насчет PTP")' },
      { name: 'description', type: 'String (nullable)', isNullable: true },
      { name: 'contractId', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'Contract', isNullable: true },
      { name: 'debtorId', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'Debtor', isNullable: true },
      { name: 'assignedTo', type: 'String (UUID)', isFk: true, fkTable: 'User', comment: 'Исполнитель задачи' },
      { name: 'createdBy', type: 'String (UUID)', isFk: true, fkTable: 'User' },
      { name: 'priority', type: 'TaskPriority (Enum)', comment: '"low", "medium", "high", "urgent"' },
      { name: 'type', type: 'TaskType (Enum)', comment: '"call", "email", "sms", "meeting", "document", "other"' },
      { name: 'status', type: 'TaskStatus (Enum)', comment: '"pending", "in_progress", "completed", "cancelled"' },
      { name: 'dueDate', type: 'DateTime', comment: 'Запланированный срок выполнения' },
      { name: 'completedAt', type: 'DateTime (nullable)', isNullable: true },
      { name: 'createdAt', type: 'DateTime' },
      { name: 'updatedAt', type: 'DateTime' }
    ]
  },
  {
    name: 'Interaction',
    description: 'Журнал активности (история всех контактов, звонков, писем и системных заметок) по должнику.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true },
      { name: 'contractId', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'Contract', isNullable: true },
      { name: 'debtorId', type: 'String (UUID)', isFk: true, fkTable: 'Debtor' },
      { name: 'userId', type: 'String (UUID)', isFk: true, fkTable: 'User', comment: 'Сотрудник, производивший контакт' },
      { name: 'type', type: 'InteractionType (Enum)', comment: '"call", "email", "sms", "whatsapp", "meeting", "note"' },
      { name: 'direction', type: 'String (nullable)', isNullable: true, comment: '"inbound" (входящий) или "outbound" (исходящий)' },
      { name: 'subject', type: 'String (nullable)', isNullable: true },
      { name: 'description', type: 'String', comment: 'Детальные результаты разговора / заметка' },
      { name: 'duration', type: 'Int (nullable)', isNullable: true, comment: 'Продолжительность звонка в секундах' },
      { name: 'result', type: 'String (nullable)', isNullable: true, comment: 'Резюме/Исход (например, "Отказ платить", "Получено обещание")' },
      { name: 'heldAt', type: 'DateTime', comment: 'Время фактически состоявшегося разговора' },
      { name: 'recordingUrl', type: 'String (nullable)', isNullable: true, comment: 'Ссылка на записанный аудиопоток звонка в хранилище' },
      { name: 'createdAt', type: 'DateTime' }
    ]
  },
  {
    name: 'ContractPipeline',
    description: 'Отражает текущий этап договора на воронке взыскания.',
    fields: [
      { name: 'id', type: 'String (UUID)', isId: true, isPk: true },
      { name: 'contractId', type: 'String (UUID)', isFk: true, fkTable: 'Contract', isUnique: true },
      { name: 'stageId', type: 'String (UUID)', isFk: true, fkTable: 'PipelineStage' },
      { name: 'assignedTo', type: 'String (UUID) (nullable)', isFk: true, fkTable: 'User', isNullable: true },
      { name: 'enteredAt', type: 'DateTime', comment: 'Время входа договора на данный этап воронки' },
      { name: 'deadline', type: 'DateTime (nullable)', isNullable: true, comment: 'Длительность нахождения на этапе' },
      { name: 'exitedAt', type: 'DateTime (nullable)', isNullable: true }
    ]
  }
];

export const MODULES_DATA: ModuleInfo[] = [
  {
    id: 'auth',
    name: 'Auth & Roles (RBAC)',
    icon: 'ShieldAlert',
    priority: 'P0',
    status: 'Required for MVP',
    description: 'Контроль доступа, регистрация, ролевые политики (RBAC) и защита конфиденциальных данных клиентов.',
    techStack: ['NestJS', 'PassportJWT', 'bcrypt', 'React Context', 'Zustand'],
    functionalities: [
      'Вход в систему под ролями "admin", "manager", "collector", "viewer"',
      'Выдача двух токенов JWT (Access Token в памяти, Refresh Token во влагозащищенной HttpOnly куке)',
      'Навешивание NestJS гвардов на чувствительные методы контракта/должника',
      'Профиль взыскателя с историей сессий и логом последних логов безопасности'
    ],
    endpoints: [
      { method: 'POST', path: '/api/auth/register', description: 'Регистрация нового пользователя (только Админ)' },
      { method: 'POST', path: '/api/auth/login', description: 'Авторизация по логину и паролю. Генерация JWT', responseBody: '{ "accessToken": "...", "user": { "role": "collector" } }' },
      { method: 'POST', path: '/api/auth/logout', description: 'Закрытие сессии с инвалидацией Refresh Token в БД' },
      { method: 'POST', path: '/api/auth/refresh', description: 'Обновление пары токенов с проверкой куки' },
      { method: 'GET', path: '/api/auth/me', description: 'Запрос профиля авторизованного пользователя на фронт' }
    ]
  },
  {
    id: 'debtors',
    name: 'Debtors & Contracts Core',
    icon: 'Users',
    priority: 'P0',
    status: 'Required for MVP',
    description: 'Управление реестрами должников, их кредитными договорами, автоматический импорт Excel-выписок и ведение аудита изменений.',
    techStack: ['NestJS CLI', 'Prisma ORM', 'xlsx-parser', 'Postgre FTS', 'Soft Delete Middleware'],
    functionalities: [
      'Детальная карточка должника: ФИО, паспорта, адреса, телефоны, реестр договоров',
      'Парсер XLSX файлов банковских контрактов для массовой заливки',
      'Автоматическое индексирование для интеллектуального полнотекстового поиска за <500мс',
      'Таблица аудиторского следа: ведение логов DebtorHistory каждого измененного поля взыскателем'
    ],
    endpoints: [
      { method: 'GET', path: '/api/debtors', description: 'Получение списка должников с пагинацией и сложной фильтрацией' },
      { method: 'POST', path: '/api/debtors', description: 'Создание карточки нового должника' },
      { method: 'GET', path: '/api/debtors/:id', description: 'Получение детальных анкетных данных должника' },
      { method: 'PATCH', path: '/api/debtors/:id', description: 'Редактирование профиля должника. Пишет данные в DebtorHistory' },
      { method: 'POST', path: '/api/debtors/import', description: 'Закачка XLSX/CSV реестра для парсинга и массового создания долговых карточек' },
      { method: 'GET', path: '/api/debtors/:id/history', description: 'История изменений анкетных записей по должнику' }
    ]
  },
  {
    id: 'pipeline',
    name: 'Kanban Pipeline & Stages',
    icon: 'Kanban',
    priority: 'P0',
    status: 'Required for MVP',
    description: 'Интерактивная доска для ведения дел должников по этапам взыскания (мягкое до судебного, судебное производство, приставы и списание).',
    techStack: ['Framer Motion DnD / @hello-pangea/dnd', 'NestJS Pipeline Controller', 'Prisma Transactions'],
    functionalities: [
      'Интерактивная Kanban доска со столбцами этапов Soft Collection',
      'Drag-and-drop перетаскивание договоров с мгновенной блокировкой записи или обновлением БД',
      'Счетчик aggregate-сумм и количества договоров в шапках колонок',
      'Настройка лимитов нахождения договоров на конкретном этапе воронки (SLA)'
    ],
    endpoints: [
      { method: 'GET', path: '/api/pipeline/stages', description: 'Получение списка этапов доски их индексов и цветов для рендеринга' },
      { method: 'GET', path: '/api/pipeline/contracts', description: 'Распределенный список договоров для Kanban доски' },
      { method: 'PATCH', path: '/api/pipeline/move', description: 'Перемещение карточки контракта на другой этап воронки (валидируется сервером)', requestBody: '{ "contractId": "...", "targetStageId": "..." }' },
      { method: 'GET', path: '/api/pipeline/stats', description: 'Аналитика времени цикла прохождения воронки' }
    ]
  },
  {
    id: 'tasks',
    name: 'Tasks & Reminders',
    icon: 'Calendar',
    priority: 'P1',
    status: 'Required for MVP',
    description: 'Система сквозного календарного планирования касаний, автоматическая очередь ежедневных звонков операторам.',
    techStack: ['Class Validator', 'Prisma Cascade', 'Calendar Integration Utilities', 'CronScheduler'],
    functionalities: [
      'Стандартный Todo журнал сотрудника: фильтрация: "Просрочено", "Сегодня", "На завтра"',
      'Компонент full-sized календаря для планирования дней наперед',
      'Простановка приоритетов задачам: low, medium, high, urgent',
      'Привязка карточки звонка к конкретной задаче, завершающая задачу при заполнении лога'
    ],
    endpoints: [
      { method: 'GET', path: '/api/tasks', description: 'Выборка журнала задач (с делением на персональные задачи и задачи отдела)' },
      { method: 'POST', path: '/api/tasks', description: 'Ручное создание задачи для взыскателя' },
      { method: 'PATCH', path: '/api/tasks/:id', description: 'Смена статуса задачи, редактирование дедлайна' },
      { method: 'PATCH', path: '/api/tasks/:id/complete', description: 'Завершение задачи с фиксацией времени' },
      { method: 'GET', path: '/api/tasks/calendar', description: 'Агрегированные события по дням календаря' }
    ]
  },
  {
    id: 'interactions',
    name: 'Interactions & CALL Logger',
    icon: 'PhoneCall',
    priority: 'P1',
    status: 'Required for MVP',
    description: 'Протоколирование телефонных контактов, генерация автоматических заметок касания, конструктор скриптов разговора для взыскателей.',
    techStack: ['Audio blob integrations', 'Markdown renderers', 'NestJS Multer Storage'],
    functionalities: [
      'Форма "Быстрой фиксации разговора": запись исхода звонка в один клик',
      'Интерактивный суфлер скриптов разговора: оператор видит блоки ответов должника на экране в процессе беседы',
      'Протокол всех контактов: авторы, участники, продолжительность, ссылки на аудиозапись звонка',
      'Автогенерация анкетных писем или SMS событий по шаблонам взаимодействия'
    ],
    endpoints: [
      { method: 'POST', path: '/api/interactions', description: 'Добавление записи о совершенном контакте (звонок, выезд, СМС)', requestBody: '{ "debtorId": "uuid", "type": "call", "description": "Отказывается платить" }' },
      { method: 'GET', path: '/api/interactions/debtor/:debtorId', description: 'Получение полной хронологической ленты активности по должнику' },
      { method: 'GET', path: '/api/scripts', description: 'Список скриптов для операторов в зависимости от психотипа и этапа воронки долга' }
    ]
  },
  {
    id: 'ptp',
    name: 'Promise-to-Pay (PTP) Engine',
    icon: 'BadgeCheck',
    priority: 'P0',
    status: 'Required for MVP',
    description: 'Движок управления обещаниями оплаты: трекинг дат обещаний, фиксация сумм гарантированных оплат и контроль нарушений.',
    techStack: ['NestJS Workers (BullMQ)', 'Redis Сache', 'Atomic Prisma Transactions'],
    functionalities: [
      'Инструмент создания PTP (сумма гарантии, срок планируемой оплаты, комментарии)',
      'Интеллектуальная утилита мониторинга: перевод статуса договора в "Overdue" ровно в 18:00 при отсутствии платежа в целевую дату',
      'Подсчет коэффициента собираемости индивидуально для каждого взыскателя (конверсия из PTP в Fulfillment платеж)',
      'Мульти-валидатор сумм: частичная оплата оставляет PTP активным со снижением долга'
    ],
    endpoints: [
      { method: 'POST', path: '/api/ptp', description: 'Фиксация обещания от созвона с занесением даты PTP', requestBody: '{ "contractId": "...", "promisedAmount": 15000, "promisedDate": "2026-06-15" }' },
      { method: 'PATCH', path: '/api/ptp/:id', description: 'Обновление параметров обязательства должника' },
      { method: 'PATCH', path: '/api/ptp/:id/broken', description: 'Маркировка обещания нарушенным (автоматически или вручную оператором)' },
      { method: 'GET', path: '/api/ptp/upcoming', description: 'Выгрузка обещаний оплаты, дедлайн которых истекает на этой неделе' }
    ]
  },
  {
    id: 'analytics',
    name: 'Dashboard Analytics & KPI',
    icon: 'TrendingUp',
    priority: 'P1',
    status: 'Required for MVP',
    description: 'Дашборд директора и менеджеров: графики сборов, выполнение планов, производительность коллекторов и структуры старения задолженностей.',
    techStack: ['Recharts D3', 'Prisma Raw SQL Aggregations', 'exceljs (reports generator)'],
    functionalities: [
      'График Collection Rate: сравнение планового портфеля к фактическому возврату инвестиций',
      'Круговые диаграммы структуры старения портфеля (Бакеты: 1-30, 31-90, 91-180, 180+ дней просрочки)',
      'Таблица рекордов коллекторов (Leaderboard по сборам с подсчетом бонусов)',
      'Выгрузка годовых / квартальных финансовых реестров в Excel файлы весом в тысячи строк за секунды'
    ],
    endpoints: [
      { method: 'GET', path: '/api/analytics/dashboard', description: 'Получение показателей дашборда KPI (активные долги, PTP Rate, сборы)' },
      { method: 'GET', path: '/api/analytics/collection-rate', description: 'Временной ряд для построения графиков доходности/сборов' },
      { method: 'GET', path: '/api/analytics/overdue-aging', description: 'Распределение портфелей задолженностей по бакетам' },
      { method: 'POST', path: '/api/analytics/export', description: 'Генерация XLSX бинарного файла аналитического отчета по портфелю задолженностей' }
    ]
  }
];

export const MOCK_CLIENTS: ClientData[] = [
  {
    id: 'deb-1',
    fullName: 'Иванов Пётр Сергеевич',
    phone: '+7 (911) 234-56-78',
    contractNumber: 'Д-401129-25',
    debtAmount: 120000,
    remainingAmount: 95000,
    daysOverdue: 12,
    stage: 'negotiation',
    collector: 'Султанов Тимур',
    lastInteraction: 'Обещал найти работу и внести первый платеж до конца недели.',
    lastInteractionDate: '25.05.2026'
  },
  {
    id: 'deb-2',
    fullName: 'Александрова Ольга Игоревна',
    phone: '+7 (903) 987-65-43',
    contractNumber: 'Д-882310-24',
    debtAmount: 45000,
    remainingAmount: 45000,
    daysOverdue: 45,
    stage: 'ptp',
    collector: 'Дмитриева Елена',
    lastInteraction: 'Обещание оплаты (PTP) на сумму 15,000 руб. Срок: 30.05.2026.',
    lastInteractionDate: '26.05.2026'
  },
  {
    id: 'deb-3',
    fullName: 'Кравцов Михаил Юрьевич',
    phone: '+7 (926) 441-11-22',
    contractNumber: 'Д-502120-25',
    debtAmount: 350000,
    remainingAmount: 350000,
    daysOverdue: 120,
    stage: 'escalated',
    collector: 'Султанов Тимур',
    lastInteraction: 'Не выходит на связь. Документы подготовлены для отправки мировому судье.',
    lastInteractionDate: '20.05.2026'
  },
  {
    id: 'deb-4',
    fullName: 'Смирнова Анна Владимировна',
    phone: '+7 (985) 321-45-67',
    contractNumber: 'Д-102938-23',
    debtAmount: 80000,
    remainingAmount: 5000,
    daysOverdue: 5,
    stage: 'payment_pending',
    collector: 'Дмитриева Елена',
    lastInteraction: 'Клиент внес 75,000. Остаток 5,000 обещала перевести в течение 3х дней.',
    lastInteractionDate: '27.05.2026'
  },
  {
    id: 'deb-5',
    fullName: 'Кузнецов Сергей Петрович',
    phone: '+7 (909) 123-11-22',
    contractNumber: 'Д-901123-22',
    debtAmount: 151000,
    remainingAmount: 151000,
    daysOverdue: 210,
    stage: 'new',
    collector: 'Султанов Тимур',
    lastInteraction: 'Новое дело загружено из банка. Контактные данные проверяются.',
    lastInteractionDate: '27.05.2026'
  }
];

export const KANBAN_STAGES_LIST: KanbanStage[] = [
  { id: 'new', name: 'New (Новые)', color: 'border-l-blue-500 bg-blue-50/40 text-blue-700', cards: [MOCK_CLIENTS[4]] },
  { id: 'contacted', name: 'Contacted (Контакт)', color: 'border-l-purple-500 bg-purple-50/40 text-purple-700', cards: [] },
  { id: 'negotiation', name: 'Negotiation (Переговоры)', color: 'border-l-amber-500 bg-amber-50/40 text-amber-700', cards: [MOCK_CLIENTS[0]] },
  { id: 'ptp', name: 'PTP (Получено обещание)', color: 'border-l-pink-500 bg-pink-50/40 text-pink-700', cards: [MOCK_CLIENTS[1]] },
  { id: 'payment_pending', name: 'Payment Pending (Ожидание платежа)', color: 'border-l-indigo-500 bg-indigo-50/40 text-indigo-700', cards: [MOCK_CLIENTS[3]] },
  { id: 'escalated', name: 'Escalated / Court (Суд)', color: 'border-l-red-500 bg-red-50/40 text-red-700', cards: [MOCK_CLIENTS[2]] }
];
