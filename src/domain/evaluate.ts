import type { Channel, Region } from "@prisma/client";
import type { DenyReason, EvaluateInput, EvaluateResult, PreferenceEntry } from "./types.js";
import { isMarketingNotificationType, isWithinQuietHours } from "./quiet-hours.js";

export interface EvaluateContext {
  preferences: PreferenceEntry[];
  globalPolicyDeny: boolean;
  timezone: string;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

export function evaluateNotification(
  input: EvaluateInput,
  context: EvaluateContext,
): EvaluateResult {
  if (context.globalPolicyDeny) {
    return { decision: "deny", reason: "blocked_by_global_policy" };
  }

  const preference = context.preferences.find(
    (p) => p.notificationType === input.notificationType && p.channel === input.channel,
  );

  if (!preference || !preference.enabled) {
    const reason: DenyReason =
      preference?.source === "user" ? "blocked_by_user_preference" : "blocked_by_default";
    return { decision: "deny", reason };
  }

  if (
    isMarketingNotificationType(input.notificationType) &&
    context.quietHoursStart &&
    context.quietHoursEnd &&
    isWithinQuietHours(
      input.datetime,
      context.timezone,
      context.quietHoursStart,
      context.quietHoursEnd,
    )
  ) {
    return { decision: "deny", reason: "blocked_by_quiet_hours" };
  }

  return { decision: "allow", reason: "allowed" };
}

export function buildEffectivePreferences(
  defaults: Array<{ notificationType: string; channel: Channel; enabled: boolean }>,
  userOverrides: Array<{ notificationType: string; channel: Channel; enabled: boolean }>,
): PreferenceEntry[] {
  const overrideMap = new Map(
    userOverrides.map((o) => [`${o.notificationType}:${o.channel}`, o]),
  );

  const keys = new Set<string>();
  for (const d of defaults) {
    keys.add(`${d.notificationType}:${d.channel}`);
  }
  for (const o of userOverrides) {
    keys.add(`${o.notificationType}:${o.channel}`);
  }

  const result: PreferenceEntry[] = [];
  for (const key of keys) {
    const override = overrideMap.get(key);
    if (override) {
      result.push({
        notificationType: override.notificationType,
        channel: override.channel,
        enabled: override.enabled,
        source: "user",
      });
      continue;
    }

    const def = defaults.find((d) => `${d.notificationType}:${d.channel}` === key);
    if (def) {
      result.push({
        notificationType: def.notificationType,
        channel: def.channel,
        enabled: def.enabled,
        source: "default",
      });
    }
  }

  return result.sort((a, b) =>
    a.notificationType.localeCompare(b.notificationType) ||
    a.channel.localeCompare(b.channel),
  );
}

export function matchesGlobalPolicy(
  policies: Array<{ notificationType: string; channel: Channel; region: Region }>,
  input: Pick<EvaluateInput, "notificationType" | "channel" | "region">,
): boolean {
  return policies.some(
    (p) =>
      p.notificationType === input.notificationType &&
      p.channel === input.channel &&
      p.region === input.region,
  );
}
