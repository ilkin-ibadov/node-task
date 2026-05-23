import { createHash } from "node:crypto";
import { prisma } from "../infrastructure/db.js";
import { logPreferenceUpdated } from "../infrastructure/logger.js";
import { buildEffectivePreferences } from "../domain/evaluate.js";
import type {
  PreferenceEntry,
  UpdatePreferencesInput,
  UserPreferencesResponse,
} from "../domain/types.js";

async function loadDefaults() {
  return prisma.defaultPreference.findMany();
}

async function ensureUser(userId: string) {
  return prisma.user.upsert({
    where: { id: userId },
    create: { id: userId },
    update: {},
  });
}

async function getEffectivePreferences(userId: string): Promise<PreferenceEntry[]> {
  const [defaults, userPrefs] = await Promise.all([
    loadDefaults(),
    prisma.userPreference.findMany({ where: { userId } }),
  ]);

  return buildEffectivePreferences(defaults, userPrefs);
}

export async function getUserPreferences(userId: string): Promise<UserPreferencesResponse> {
  const user = await ensureUser(userId);

  const preferences = await getEffectivePreferences(userId);

  const quietHours =
    user.quietHoursStart && user.quietHoursEnd
      ? {
          start: user.quietHoursStart,
          end: user.quietHoursEnd,
          timezone: user.timezone,
        }
      : null;

  return {
    userId,
    timezone: user.timezone,
    quietHours,
    preferences,
  };
}

function hashPayload(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export async function updateUserPreferences(
  userId: string,
  input: UpdatePreferencesInput,
  idempotencyKey?: string,
): Promise<UserPreferencesResponse> {
  await ensureUser(userId);

  const payloadForHash = {
    changes: input.changes ?? [],
    quietHours: input.quietHours ?? undefined,
  };
  const payloadHash = hashPayload(payloadForHash);

  if (idempotencyKey) {
    const existing = await prisma.preferenceChange.findUnique({
      where: {
        idempotencyKey_userId: { idempotencyKey, userId },
      },
    });

    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        const error = new Error("Idempotency key conflict") as Error & { statusCode: number };
        error.statusCode = 409;
        throw error;
      }
      return getUserPreferences(userId);
    }
  }

  await prisma.$transaction(async (tx) => {
    if (input.changes?.length) {
      for (const change of input.changes) {
        await tx.userPreference.upsert({
          where: {
            userId_notificationType_channel: {
              userId,
              notificationType: change.notificationType,
              channel: change.channel,
            },
          },
          create: {
            userId,
            notificationType: change.notificationType,
            channel: change.channel,
            enabled: change.enabled,
          },
          update: { enabled: change.enabled },
        });
      }
    }

    if (input.quietHours !== undefined) {
      if (input.quietHours === null) {
        await tx.user.update({
          where: { id: userId },
          data: {
            quietHoursStart: null,
            quietHoursEnd: null,
          },
        });
      } else {
        await tx.user.update({
          where: { id: userId },
          data: {
            timezone: input.quietHours.timezone,
            quietHoursStart: input.quietHours.start,
            quietHoursEnd: input.quietHours.end,
          },
        });
      }
    }

    if (idempotencyKey) {
      await tx.preferenceChange.create({
        data: { idempotencyKey, userId, payloadHash },
      });
    }
  });

  logPreferenceUpdated({
    userId,
    changes: input.changes ?? [],
    quietHoursUpdated: input.quietHours !== undefined,
  });

  return getUserPreferences(userId);
}
