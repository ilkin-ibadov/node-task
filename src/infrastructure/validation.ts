import { Channel, Region } from "@prisma/client";
import { z } from "zod";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);

export const quietHoursSchema = z.object({
  start: timeSchema,
  end: timeSchema,
  timezone: z.string().min(1),
});

export const preferenceChangeSchema = z.object({
  action: z.literal("set_enabled"),
  notificationType: z.string().min(1),
  channel: z.nativeEnum(Channel),
  enabled: z.boolean(),
});

export const updatePreferencesSchema = z.object({
  changes: z.array(preferenceChangeSchema).optional(),
  quietHours: quietHoursSchema.nullable().optional(),
  idempotencyKey: z.string().min(1).optional(),
});

export const evaluateSchema = z.object({
  userId: z.string().min(1),
  notificationType: z.string().min(1),
  channel: z.nativeEnum(Channel),
  region: z.nativeEnum(Region),
  datetime: z.string().datetime(),
});
