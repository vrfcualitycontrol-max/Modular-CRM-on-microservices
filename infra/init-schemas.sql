-- Инициализация отдельных schemas PostgreSQL для каждого микросервиса
-- Этот файл выполняется автоматически при первом запуске postgres контейнера

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS users;
CREATE SCHEMA IF NOT EXISTS debtors;
CREATE SCHEMA IF NOT EXISTS pipeline;
CREATE SCHEMA IF NOT EXISTS tasks;
CREATE SCHEMA IF NOT EXISTS interactions;
CREATE SCHEMA IF NOT EXISTS ptp;
CREATE SCHEMA IF NOT EXISTS analytics;
CREATE SCHEMA IF NOT EXISTS notifications;

-- Выдача полных прав пользователю crm_user на все созданные schemas
GRANT ALL ON SCHEMA auth TO crm_user;
GRANT ALL ON SCHEMA users TO crm_user;
GRANT ALL ON SCHEMA debtors TO crm_user;
GRANT ALL ON SCHEMA pipeline TO crm_user;
GRANT ALL ON SCHEMA tasks TO crm_user;
GRANT ALL ON SCHEMA interactions TO crm_user;
GRANT ALL ON SCHEMA ptp TO crm_user;
GRANT ALL ON SCHEMA analytics TO crm_user;
GRANT ALL ON SCHEMA notifications TO crm_user;

-- Права для будущих таблиц (автогрант для всех новых объектов)
ALTER DEFAULT PRIVILEGES IN SCHEMA auth GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA users GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA debtors GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA pipeline GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA tasks GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA interactions GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA ptp GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA analytics GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA notifications GRANT ALL ON TABLES TO crm_user;
