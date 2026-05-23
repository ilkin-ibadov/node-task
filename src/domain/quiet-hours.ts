import { DateTime } from "luxon";

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(time: string): number {
  const match = TIME_PATTERN.exec(time);
  if (!match) {
    throw new Error(`Invalid time format: ${time}`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function isMarketingNotificationType(notificationType: string): boolean {
  return notificationType.startsWith("marketing_");
}

export function isWithinQuietHours(
  datetimeIso: string,
  timezone: string,
  start: string,
  end: string,
): boolean {
  const local = DateTime.fromISO(datetimeIso, { zone: "utc" }).setZone(timezone);
  if (!local.isValid) {
    throw new Error(`Invalid datetime or timezone: ${datetimeIso}, ${timezone}`);
  }

  const currentMinutes = local.hour * 60 + local.minute;
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);

  if (startMinutes === endMinutes) {
    return false;
  }

  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}
