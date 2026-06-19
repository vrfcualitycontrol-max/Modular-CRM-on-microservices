-- Analytics service имеет READ-ONLY доступ ко всем schemas
-- Этот скрипт должен быть запущен ПОСЛЕ init-schemas.sql

-- Создаём read-only пользователя для analytics-service
CREATE USER crm_analytics_ro WITH PASSWORD 'analytics_readonly_pass';

-- Выдаём права на CONNECT к базе данных
GRANT CONNECT ON DATABASE soft_collection_crm TO crm_analytics_ro;

-- Выдаём права USAGE на все schemas (для чтения)
GRANT USAGE ON SCHEMA auth, users, debtors, pipeline, tasks,
  interactions, ptp, notifications TO crm_analytics_ro;

-- Выдаём права SELECT на все текущие таблицы
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA users TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA debtors TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA pipeline TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA tasks TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA interactions TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA ptp TO crm_analytics_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA notifications TO crm_analytics_ro;

-- Автогрант для будущих таблиц
ALTER DEFAULT PRIVILEGES IN SCHEMA auth GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA users GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA debtors GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA pipeline GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA tasks GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA interactions GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA ptp GRANT SELECT ON TABLES TO crm_analytics_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA notifications GRANT SELECT ON TABLES TO crm_analytics_ro;
