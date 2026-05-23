import { Channel } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  buildEffectivePreferences,
  evaluateNotification,
  matchesGlobalPolicy,
} from "../../src/domain/evaluate.js";

describe("evaluateNotification", () => {
  const defaults = [
    { notificationType: "transactional_email", channel: Channel.email, enabled: true },
    { notificationType: "marketing_email", channel: Channel.email, enabled: false },
    { notificationType: "marketing_push", channel: Channel.push, enabled: false },
    { notificationType: "transactional_push", channel: Channel.push, enabled: true },
  ];

  it("denies when global policy matches", () => {
    const result = evaluateNotification(
      {
        userId: "u1",
        notificationType: "marketing_sms",
        channel: Channel.sms,
        region: "EU",
        datetime: "2026-05-21T12:00:00.000Z",
      },
      {
        preferences: buildEffectivePreferences(defaults, []),
        globalPolicyDeny: true,
        timezone: "UTC",
        quietHoursStart: null,
        quietHoursEnd: null,
      },
    );
    expect(result).toEqual({ decision: "deny", reason: "blocked_by_global_policy" });
  });

  it("denies marketing during quiet hours but allows transactional", () => {
    const prefs = buildEffectivePreferences(defaults, [
      { notificationType: "marketing_push", channel: Channel.push, enabled: true },
    ]);
    const context = {
      preferences: prefs,
      globalPolicyDeny: false,
      timezone: "Europe/Berlin",
      quietHoursStart: "22:00",
      quietHoursEnd: "08:00",
    };

    const marketing = evaluateNotification(
      {
        userId: "u1",
        notificationType: "marketing_push",
        channel: Channel.push,
        region: "EU",
        datetime: "2026-05-21T21:00:00.000Z",
      },
      context,
    );
    expect(marketing.reason).toBe("blocked_by_quiet_hours");

    const transactional = evaluateNotification(
      {
        userId: "u1",
        notificationType: "transactional_push",
        channel: Channel.push,
        region: "EU",
        datetime: "2026-05-21T21:00:00.000Z",
      },
      context,
    );
    expect(transactional).toEqual({ decision: "allow", reason: "allowed" });
  });

  it("matches global policy helper", () => {
    expect(
      matchesGlobalPolicy(
        [{ notificationType: "marketing_sms", channel: Channel.sms, region: "EU" }],
        { notificationType: "marketing_sms", channel: Channel.sms, region: "EU" },
      ),
    ).toBe(true);
  });
});
