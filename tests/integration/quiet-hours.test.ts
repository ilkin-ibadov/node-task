import { afterEach, describe, expect, it } from "vitest";
import { api, cleanupUser } from "../helpers.js";

const userId = "test-user-quiet-hours";

describe("quiet hours", () => {
  afterEach(async () => {
    await cleanupUser(userId);
  });

  it("blocks marketing push during quiet hours but allows transactional", async () => {
    await api()
      .post(`/users/${userId}/preferences`)
      .send({
        changes: [
          {
            action: "set_enabled",
            notificationType: "marketing_push",
            channel: "push",
            enabled: true,
          },
        ],
        quietHours: {
          start: "22:00",
          end: "08:00",
          timezone: "Europe/Berlin",
        },
      })
      .expect(200);

    const marketingRes = await api()
      .post("/evaluate")
      .send({
        userId,
        notificationType: "marketing_push",
        channel: "push",
        region: "EU",
        datetime: "2026-05-21T21:00:00.000Z",
      })
      .expect(200);

    expect(marketingRes.body).toEqual({
      decision: "deny",
      reason: "blocked_by_quiet_hours",
    });

    const transactionalRes = await api()
      .post("/evaluate")
      .send({
        userId,
        notificationType: "transactional_push",
        channel: "push",
        region: "EU",
        datetime: "2026-05-21T21:00:00.000Z",
      })
      .expect(200);

    expect(transactionalRes.body).toEqual({
      decision: "allow",
      reason: "allowed",
    });
  });
});
