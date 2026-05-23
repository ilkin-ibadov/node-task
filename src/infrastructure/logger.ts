import pino from "pino";

const level = process.env.LOG_LEVEL ?? "info";

export const logger = pino({
  level,
  base: { service: "notification-preferences" },
});

export function logPreferenceUpdated(data: {
  userId: string;
  changes: unknown;
  quietHoursUpdated: boolean;
}) {
  logger.info({ event: "preference.updated", ...data });
}

export function logEvaluateDecision(data: {
  userId: string;
  notificationType: string;
  channel: string;
  region: string;
  decision: string;
  reason: string;
}) {
  logger.info({ event: "evaluate.decision", ...data });
}
