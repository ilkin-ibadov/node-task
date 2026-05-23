import { prisma } from "../infrastructure/db.js";
import { logEvaluateDecision } from "../infrastructure/logger.js";
import {
  buildEffectivePreferences,
  evaluateNotification,
  matchesGlobalPolicy,
} from "../domain/evaluate.js";
import type { EvaluateInput, EvaluateResult } from "../domain/types.js";

export async function evaluateSendNotification(
  input: EvaluateInput,
): Promise<EvaluateResult> {
  const user = await prisma.user.upsert({
    where: { id: input.userId },
    create: { id: input.userId },
    update: {},
  });

  const [defaults, userPrefs, policies] = await Promise.all([
    prisma.defaultPreference.findMany(),
    prisma.userPreference.findMany({ where: { userId: input.userId } }),
    prisma.globalPolicy.findMany({
      where: {
        notificationType: input.notificationType,
        channel: input.channel,
        region: input.region,
        effect: "deny",
      },
    }),
  ]);

  const preferences = buildEffectivePreferences(defaults, userPrefs);
  const globalPolicyDeny = matchesGlobalPolicy(policies, input);

  const result = evaluateNotification(input, {
    preferences,
    globalPolicyDeny,
    timezone: user.timezone,
    quietHoursStart: user.quietHoursStart,
    quietHoursEnd: user.quietHoursEnd,
  });

  logEvaluateDecision({
    userId: input.userId,
    notificationType: input.notificationType,
    channel: input.channel,
    region: input.region,
    decision: result.decision,
    reason: result.reason,
  });

  return result;
}
