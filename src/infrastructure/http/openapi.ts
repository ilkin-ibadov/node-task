export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Notification Preferences Service API",
    version: "1.0.0",
    description:
      "Сервис управления предпочтениями уведомлений: дефолты, пользовательские настройки, глобальные политики, quiet hours и проверка возможности отправки.",
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Локальная разработка",
    },
  ],
  tags: [
    { name: "Health", description: "Проверка доступности сервиса" },
    { name: "Preferences", description: "Настройки уведомлений пользователя" },
    { name: "Evaluate", description: "Проверка возможности отправки уведомления" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          "200": {
            description: "Сервис доступен",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                  },
                  required: ["status"],
                },
              },
            },
          },
        },
      },
    },
    "/users/{id}/preferences": {
      get: {
        tags: ["Preferences"],
        summary: "Получить предпочтения пользователя",
        description:
          "Возвращает effective preferences (дефолт + override пользователя), таймзону и quiet hours. Пользователь создаётся автоматически при первом запросе.",
        parameters: [{ $ref: "#/components/parameters/UserId" }],
        responses: {
          "200": {
            description: "Текущие предпочтения",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UserPreferencesResponse" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Preferences"],
        summary: "Изменить предпочтения пользователя",
        description:
          "Включение/выключение типа уведомления по каналу и настройка quiet hours. Поддерживает идемпотентность через заголовок Idempotency-Key.",
        parameters: [
          { $ref: "#/components/parameters/UserId" },
          { $ref: "#/components/parameters/IdempotencyKey" },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdatePreferencesRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Обновлённые предпочтения",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UserPreferencesResponse" },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { $ref: "#/components/responses/IdempotencyConflict" },
        },
      },
    },
    "/evaluate": {
      post: {
        tags: ["Evaluate"],
        summary: "Проверить возможность отправки уведомления",
        description:
          "Учитывает глобальные политики, effective preferences, quiet hours (только для marketing_*).",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EvaluateRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Решение allow или deny",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/EvaluateResponse" },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
  },
  components: {
    parameters: {
      UserId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", example: "user-1" },
        description: "Идентификатор пользователя",
      },
      IdempotencyKey: {
        name: "Idempotency-Key",
        in: "header",
        required: false,
        schema: { type: "string", example: "change-001" },
        description:
          "Ключ идемпотентности. Повтор с тем же ключом и телом не меняет состояние; другой payload → 409.",
      },
    },
    schemas: {
      Channel: {
        type: "string",
        enum: ["email", "sms", "push", "messenger"],
      },
      Region: {
        type: "string",
        enum: ["EU", "US", "GLOBAL"],
      },
      Decision: {
        type: "string",
        enum: ["allow", "deny"],
      },
      DenyReason: {
        type: "string",
        enum: [
          "allowed",
          "blocked_by_user_preference",
          "blocked_by_default",
          "blocked_by_global_policy",
          "blocked_by_quiet_hours",
        ],
      },
      QuietHours: {
        type: "object",
        required: ["start", "end", "timezone"],
        properties: {
          start: {
            type: "string",
            pattern: "^([01]\\d|2[0-3]):([0-5]\\d)$",
            example: "22:00",
          },
          end: {
            type: "string",
            pattern: "^([01]\\d|2[0-3]):([0-5]\\d)$",
            example: "08:00",
          },
          timezone: {
            type: "string",
            example: "Europe/Berlin",
            description: "IANA timezone",
          },
        },
      },
      PreferenceEntry: {
        type: "object",
        properties: {
          notificationType: { type: "string", example: "marketing_email" },
          channel: { $ref: "#/components/schemas/Channel" },
          enabled: { type: "boolean" },
          source: { type: "string", enum: ["default", "user"] },
        },
        required: ["notificationType", "channel", "enabled", "source"],
      },
      UserPreferencesResponse: {
        type: "object",
        properties: {
          userId: { type: "string", example: "user-1" },
          timezone: { type: "string", example: "Europe/Berlin" },
          quietHours: {
            oneOf: [{ $ref: "#/components/schemas/QuietHours" }, { type: "null" }],
          },
          preferences: {
            type: "array",
            items: { $ref: "#/components/schemas/PreferenceEntry" },
          },
        },
        required: ["userId", "timezone", "quietHours", "preferences"],
      },
      PreferenceChange: {
        type: "object",
        required: ["action", "notificationType", "channel", "enabled"],
        properties: {
          action: { type: "string", enum: ["set_enabled"] },
          notificationType: { type: "string", example: "marketing_email" },
          channel: { $ref: "#/components/schemas/Channel" },
          enabled: { type: "boolean", example: false },
        },
      },
      UpdatePreferencesRequest: {
        type: "object",
        properties: {
          changes: {
            type: "array",
            items: { $ref: "#/components/schemas/PreferenceChange" },
          },
          quietHours: {
            oneOf: [{ $ref: "#/components/schemas/QuietHours" }, { type: "null" }],
          },
          idempotencyKey: {
            type: "string",
            description: "Альтернатива заголовку Idempotency-Key",
          },
        },
      },
      EvaluateRequest: {
        type: "object",
        required: ["userId", "notificationType", "channel", "region", "datetime"],
        properties: {
          userId: { type: "string", example: "user-1" },
          notificationType: { type: "string", example: "marketing_sms" },
          channel: { $ref: "#/components/schemas/Channel" },
          region: { $ref: "#/components/schemas/Region" },
          datetime: {
            type: "string",
            format: "date-time",
            example: "2026-05-21T21:30:00.000Z",
          },
        },
      },
      EvaluateResponse: {
        type: "object",
        properties: {
          decision: { $ref: "#/components/schemas/Decision" },
          reason: { $ref: "#/components/schemas/DenyReason" },
        },
        required: ["decision", "reason"],
      },
      ValidationError: {
        type: "object",
        properties: {
          error: { type: "string", example: "validation_error" },
          details: { type: "object" },
        },
      },
      IdempotencyConflict: {
        type: "object",
        properties: {
          error: { type: "string", example: "idempotency_conflict" },
          message: { type: "string" },
        },
      },
    },
    responses: {
      ValidationError: {
        description: "Ошибка валидации",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ValidationError" },
          },
        },
      },
      IdempotencyConflict: {
        description: "Конфликт idempotency-ключа",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/IdempotencyConflict" },
          },
        },
      },
    },
  },
} as const;
