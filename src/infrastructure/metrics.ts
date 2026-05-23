/**
 * Заготовка для метрик в продакшене (Prometheus / OpenTelemetry).
 *
 * evaluate_decisions_total{decision, reason}
 * evaluate_duration_seconds
 * preference_updates_total
 */

export const metricsPlaceholders = {
  evaluateDecisions: "evaluate_decisions_total",
  evaluateDuration: "evaluate_duration_seconds",
  preferenceUpdates: "preference_updates_total",
} as const;
