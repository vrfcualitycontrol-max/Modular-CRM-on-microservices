# 🚀 Deployment Guide — Soft Collection CRM

## Оглавление
1. [Требования](#требования)
2. [Dev окружение (локально)](#dev-окружение)
3. [Production на VPS](#production-на-vps)
4. [SSL/HTTPS (Let's Encrypt)](#ssl-https)
5. [Переменные окружения](#переменные-окружения)
6. [Резервное копирование](#резервное-копирование)
7. [Обновление приложения](#обновление-приложения)
8. [Мониторинг](#мониторинг)
9. [Устранение неполадок](#устранение-неполадок)

---

## Требования

### Для разработки (Dev)
- Docker Desktop 4.x+
- Docker Compose 2.x+
- Node.js 20+ (для локальной разработки без Docker)
- Git

### Для production (VPS)
- Ubuntu 22.04 LTS
- RAM: минимум 4 GB (рекомендуется 8 GB)
- CPU: 2+ ядра
- Диск: 20+ GB SSD
- Docker Engine 24+
- Docker Compose Plugin
- Открытые порты: 80, 443

---

## Dev окружение

### 1. Клонирование и настройка

```bash
git clone https://github.com/vrfcualitycontrol-max/Modular-CRM-on-microservices.git
cd "Modular CRM on Microservices"

# Копируем шаблон переменных окружения
cp .env.example .env
```

### 2. Редактируем `.env`

```bash
# Минимальная настройка для dev (уже заполнено в .env.example):
JWT_SECRET="your_random_64_char_secret"
NODE_ENV="development"
```

### 3. Запуск

```bash
# Запуск всех сервисов
docker compose up -d

# Проверка статуса
docker compose ps

# Посмотреть логи
docker compose logs -f

# Только конкретный сервис
docker compose logs -f auth-service
```

### 4. Инициализация данных

```bash
# Применяем Prisma схемы для каждого сервиса
docker compose exec auth-service npx prisma db push
docker compose exec users-service npx prisma db push
docker compose exec debtors-service npx prisma db push
docker compose exec pipeline-service npx prisma db push
docker compose exec tasks-service npx prisma db push
docker compose exec interactions-service npx prisma db push
docker compose exec ptp-service npx prisma db push
docker compose exec notifications-service npx prisma db push

# Заполняем тестовыми данными (seed)
docker compose exec auth-service npm run seed
docker compose exec pipeline-service npm run seed
```

### 5. Тестовые учётные данные

| Роль | Email | Пароль |
|---|---|---|
| Администратор | admin@crm.local | password123 |
| Руководитель | manager@crm.local | password123 |
| Коллектор 1 | collector1@crm.local | password123 |
| Коллектор 2 | collector2@crm.local | password123 |

### 6. Доступ к приложению

| Сервис | URL |
|---|---|
| **Фронтенд (CRM)** | http://localhost:8080 |
| Auth Service API docs | http://localhost:8080/api/auth/docs |
| Debtors Service docs | http://localhost:8080/api/debtors/docs |

---

## Production на VPS

### 1. Подготовка сервера (Ubuntu 22.04)

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Проверка
docker --version
docker compose version

# Открытие портов
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw enable
```

### 2. Деплой приложения

```bash
# Клонируем репозиторий
git clone https://github.com/vrfcualitycontrol-max/Modular-CRM-on-microservices.git
cd "Modular CRM on Microservices"

# Настраиваем production .env
cp .env.example .env.prod
nano .env.prod
```

### 3. Настройка `production .env`

```bash
# Обязательно изменить в production!
POSTGRES_PASSWORD=STRONG_RANDOM_PASSWORD_HERE
JWT_SECRET=CHANGE_ME_TO_RANDOM_64_CHAR_STRING_IN_PRODUCTION

# Настройки production
NODE_ENV=production
ALLOWED_ORIGINS=https://yourdomain.com

# SMTP для email-уведомлений
SMTP_HOST=smtp.your-mail-provider.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your_smtp_password
SMTP_FROM=CRM System <noreply@yourdomain.com>
```

### 4. Сборка и запуск

```bash
# Сборка production-образов
docker compose -f docker-compose.prod.yml --env-file .env.prod build

# Запуск
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d

# Проверка
docker compose -f docker-compose.prod.yml ps
```

### 5. Инициализация production БД

```bash
# Применяем схемы
for svc in auth-service users-service debtors-service pipeline-service tasks-service interactions-service ptp-service notifications-service; do
  docker compose -f docker-compose.prod.yml exec $svc npx prisma db push
done

# Создаём администратора
docker compose -f docker-compose.prod.yml exec auth-service npm run seed
```

---

## SSL/HTTPS (Let's Encrypt)

### 1. Установка Certbot

```bash
sudo apt install certbot -y
```

### 2. Получение сертификата

```bash
# Временно остановить Nginx для получения сертификата
docker compose -f docker-compose.prod.yml stop nginx

# Получить сертификат
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Сертификаты будут в:
# /etc/letsencrypt/live/yourdomain.com/fullchain.pem
# /etc/letsencrypt/live/yourdomain.com/privkey.pem
```

### 3. Настройка Nginx для HTTPS

В файле `infra/nginx/nginx.conf` раскомментировать SSL-блок:

```nginx
server {
    listen 443 ssl;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... остальная конфигурация
}

# Редирект HTTP → HTTPS
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$host$request_uri;
}
```

### 4. Монтировать сертификаты в docker-compose.prod.yml

```yaml
nginx:
  volumes:
    - /etc/letsencrypt:/etc/letsencrypt:ro
```

### 5. Авторебновление сертификата (cron)

```bash
# Добавить в crontab
sudo crontab -e

# Добавить строку (обновление в 3:00 каждое воскресенье):
0 3 * * 0 certbot renew --quiet && docker compose -f /path/to/project/docker-compose.prod.yml restart nginx
```

---

## Переменные окружения

| Переменная | Обязательна | Описание |
|---|:---:|---|
| `DATABASE_URL` | ✅ | Строка подключения к PostgreSQL |
| `POSTGRES_USER` | ✅ | Пользователь БД |
| `POSTGRES_PASSWORD` | ✅ | Пароль БД (сменить в production!) |
| `POSTGRES_DB` | ✅ | Название БД |
| `REDIS_URL` | ✅ | URL Redis (для BullMQ) |
| `NATS_URL` | ✅ | URL NATS сервера |
| `JWT_SECRET` | ✅ | Секрет JWT (64+ символа, сменить в production!) |
| `JWT_EXPIRES_IN` | ✅ | Срок жизни access token (например `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | ✅ | Срок жизни refresh token (например `7d`) |
| `NODE_ENV` | ✅ | `development` или `production` |
| `ALLOWED_ORIGINS` | ⚠️ | CORS whitelist (обязательно в production) |
| `SMTP_HOST` | ⚠️ | SMTP сервер (email-уведомления) |
| `SMTP_PORT` | ⚠️ | SMTP порт (обычно 587) |
| `SMTP_USER` | ⚠️ | SMTP логин |
| `SMTP_PASS` | ⚠️ | SMTP пароль |
| `SMTP_FROM` | ⚠️ | От кого приходят письма |
| `VITE_API_URL` | ✅ | URL API Gateway для фронтенда |
| `VITE_WS_URL` | ✅ | URL WebSocket для фронтенда |

---

## Резервное копирование

### Ручной бэкап БД

```bash
# Создать дамп
docker compose exec postgres pg_dump -U crm_user soft_collection_crm > backup_$(date +%Y%m%d).sql

# Восстановить из дампа
docker compose exec -T postgres psql -U crm_user soft_collection_crm < backup_20260716.sql
```

### Автоматический бэкап (cron)

```bash
# Создать скрипт бэкапа
cat > /home/user/backup_crm.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/user/crm_backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

cd /path/to/project
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U crm_user soft_collection_crm \
  > $BACKUP_DIR/backup_$DATE.sql

# Удаляем бэкапы старше 30 дней
find $BACKUP_DIR -name "backup_*.sql" -mtime +30 -delete

echo "Backup completed: $BACKUP_DIR/backup_$DATE.sql"
EOF

chmod +x /home/user/backup_crm.sh

# Добавить в crontab (каждый день в 2:00)
crontab -e
# Добавить: 0 2 * * * /home/user/backup_crm.sh >> /var/log/crm_backup.log 2>&1
```

---

## Обновление приложения

```bash
cd /path/to/project

# Получить последние изменения
git pull origin main

# Пересобрать и перезапустить
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d

# Применить новые миграции схем если нужно
for svc in auth-service debtors-service pipeline-service tasks-service; do
  docker compose -f docker-compose.prod.yml exec $svc npx prisma db push
done

# Проверить что всё работает
docker compose -f docker-compose.prod.yml ps
curl -s http://localhost/api/auth/health
```

---

## Мониторинг

### Просмотр логов

```bash
# Все сервисы
docker compose logs -f

# Конкретный сервис
docker compose logs -f tasks-service

# Последние 100 строк
docker compose logs --tail=100 notifications-service
```

### Health checks

```bash
# Все health endpoints
for port in 3001 3002 3003 3004 3005 3006 3007 3008 3009; do
  echo "Port $port: $(curl -s http://localhost:$port/health | jq -r .status)"
done
```

### Мониторинг ресурсов

```bash
# Статистика контейнеров
docker stats

# Размер образов и volumes
docker system df
```

---

## Устранение неполадок

### Сервис не запускается

```bash
# Смотрим детальные логи
docker compose logs auth-service --tail=50

# Проверяем переменные окружения внутри контейнера
docker compose exec auth-service env | grep JWT
```

### Проблемы с БД

```bash
# Подключиться к PostgreSQL
docker compose exec postgres psql -U crm_user -d soft_collection_crm

# Посмотреть все схемы
\dn

# Посмотреть таблицы в схеме
SET search_path TO auth;
\dt
```

### Проблемы с NATS

```bash
# Статус NATS
curl http://localhost:8222/healthz

# Мониторинг сообщений
curl http://localhost:8222/connz
```

### Перезапуск одного сервиса

```bash
docker compose restart tasks-service
```

### Полный сброс и переинициализация

```bash
# ВНИМАНИЕ: Удаляет все данные!
docker compose down -v
docker compose up -d
# Затем повторить шаги инициализации
```
