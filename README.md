# Notification Preferences Service

Сервис управления предпочтениями уведомлений — единый источник правды о том, какие типы уведомлений и по каким каналам можно отправлять пользователю с учётом дефолтов, индивидуальных настроек, глобальных политик и quiet hours.

## Стек

- TypeScript, Node.js 20+
- Express (REST API)
- PostgreSQL + Prisma
- Vitest + supertest
- Luxon (таймзоны и quiet hours)
- Pino (структурированное логирование)
- Swagger UI (OpenAPI 3)

## Требования

- Node.js 20+
- Docker (для PostgreSQL) или локальный PostgreSQL 16

## Быстрый старт

### 1. Запуск PostgreSQL

```bash
docker compose up -d
```

### 2. Настройка окружения

```bash
cp .env.example .env
```

По умолчанию `DATABASE_URL`:

```
postgresql://notifications:notifications@localhost:5432/notification_preferences
```

### 3. Установка зависимостей и миграции

```bash
npm install
npx prisma migrate deploy
npm run db:seed
```

### 4. Запуск сервиса

```bash
npm run dev
```

Сервис слушает порт `3000` (или значение `PORT` из `.env`).

Проверка: `curl http://localhost:3000/health`

## Swagger (OpenAPI)

После запуска сервиса интерактивная документация доступна по адресу:

**http://localhost:3000/api-docs**

Спецификация OpenAPI в JSON: **http://localhost:3000/api-docs/openapi.json**

В Swagger UI можно вызывать все эндпоинты напрямую из браузера.

## API

### Получить предпочтения пользователя

```bash
curl http://localhost:3000/users/user-1/preferences
```

Ответ содержит effective preferences (дефолт + override пользователя), таймзону и quiet hours.

### Изменить предпочтения

```bash
curl -X POST http://localhost:3000/users/user-1/preferences \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: change-001" \
  -d '{
    "changes": [
      {
        "action": "set_enabled",
        "notificationType": "marketing_email",
        "channel": "email",
        "enabled": false
      }
    ],
    "quietHours": {
      "start": "22:00",
      "end": "08:00",
      "timezone": "Europe/Berlin"
    }
  }'
```

Идемпотентность: повтор запроса с тем же `Idempotency-Key` и тем же телом не меняет состояние повторно. Другой payload с тем же ключом → `409 idempotency_conflict`.

### Проверить возможность отправки

```bash
curl -X POST http://localhost:3000/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-1",
    "notificationType": "marketing_sms",
    "channel": "sms",
    "region": "EU",
    "datetime": "2026-05-21T21:30:00.000Z"
  }'
```

Пример ответа:

```json
{
  "decision": "deny",
  "reason": "blocked_by_global_policy"
}
```

Возможные значения `reason`:

| reason | Описание |
|--------|----------|
| `allowed` | Отправка разрешена |
| `blocked_by_global_policy` | Глобальная политика по региону |
| `blocked_by_user_preference` | Пользователь отключил канал/тип |
| `blocked_by_default` | Отключено дефолтной настройкой |
| `blocked_by_quiet_hours` | Marketing-уведомление в quiet hours |

## Тесты

### Unit-тесты (без БД)

```bash
npm test
```

### Интеграционные тесты (нужен PostgreSQL)

```bash
docker compose up -d
npm run test:integration
```

### Все тесты

```bash
npm run test:all
```

Интеграционные тесты покрывают сценарии из ТЗ:

- дефолты для нового пользователя;
- изменение настроек пользователем;
- quiet hours (marketing блокируется, transactional — нет);
- глобальные политики (`marketing_sms` в `EU`);
- идемпотентность изменений.

## Архитектура

```
src/
  domain/           # типы, evaluate, quiet hours (чистая логика)
  application/      # use-cases: PreferencesService, EvaluateService
  infrastructure/   # Prisma, HTTP, валидация Zod, логирование
```

### Порядок проверки при evaluate

1. Глобальная политика (`GlobalPolicy`) по `(notificationType, channel, region)`
2. Effective preference: override пользователя (`UserPreference`) или дефолт (`DefaultPreference`)
3. Quiet hours — только для типов с префиксом `marketing_`; `transactional_*` не блокируются

### Данные

- **DefaultPreference** — дефолты для новых пользователей (seed)
- **UserPreference** — индивидуальные override
- **GlobalPolicy** — запреты по региону (например, `marketing_sms` + `EU`)
- **PreferenceChange** — журнал idempotency-ключей
- **User** — таймзона и quiet hours (`quietHoursStart`, `quietHoursEnd`)

Пользователь создаётся автоматически при первом обращении к API.

### Логирование

Структурированные события Pino:

- `preference.updated` — изменение настроек
- `evaluate.decision` — решение allow/deny

### Метрики в продакшене (заготовка)

Рекомендуемые метрики без реализации в MVP:

- `evaluate_decisions_total{decision, reason}` — счётчик решений
- `evaluate_duration_seconds` — гистограмма latency
- `preference_updates_total` — счётчик изменений настроек

## Что добавил бы для продакшена

- Аутентификация и авторизация (mTLS / JWT, разделение admin vs user API)
- Admin API для управления `GlobalPolicy` и `DefaultPreference`
- Rate limiting и валидация размера payload
- Полный audit log (кто и когда менял настройки)
- Health/readiness probes (`/health`, проверка PostgreSQL)
- Версионирование API
- CI/CD: lint, test, migrate, deploy
- Prometheus + Grafana, distributed tracing (OpenTelemetry)
- Кэширование effective preferences для hot path evaluate
- Outbox / event publishing при изменении настроек

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | Запуск в режиме разработки |
| `npm run build` | Сборка TypeScript |
| `npm start` | Запуск production-сборки |
| `npm test` | Интеграционные тесты |
| `npm run db:migrate` | Применить миграции |
| `npm run db:seed` | Заполнить дефолты и политики |
