#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# Backup script for Soft Collection CRM PostgreSQL database
# Расположение: infra/backup/backup.sh
# Запускать: 0 2 * * * /opt/soft-collection-crm/infra/backup/backup.sh
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# Конфигурация
BACKUP_DIR="/opt/backups/soft-collection-crm"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
DB_USER="${POSTGRES_USER:-crm_user}"
DB_NAME="${POSTGRES_DB:-soft_collection_crm}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/crm_backup_${TIMESTAMP}.sql.gz"

# Создать директорию для бэкапов
mkdir -p "${BACKUP_DIR}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting backup..."

# Создать бэкап через pg_dump
PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  --no-owner \
  --no-acl \
  --format=plain \
  | gzip > "${BACKUP_FILE}"

# Проверить размер файла
BACKUP_SIZE=$(du -sh "${BACKUP_FILE}" | cut -f1)
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup created: ${BACKUP_FILE} (${BACKUP_SIZE})"

# Удалить старые бэкапы
find "${BACKUP_DIR}" -name "crm_backup_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Old backups cleaned (older than ${RETENTION_DAYS} days)"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup completed successfully"
