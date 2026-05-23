import { afterEach, describe, expect, it } from "vitest";
import { api, cleanupUser, prisma } from "../helpers.js";

const userId = "test-user-idempotency";

describe("idempotency", () => {
  afterEach(async () => {
    await cleanupUser(userId);
  });

  it("applies the same change only once when idempotency key is reused", async () => {
    const payload = {
      changes: [
        {
          action: "set_enabled",
          notificationType: "marketing_email",
          channel: "email",
          enabled: false,
        },
      ],
    };
    const key = "idem-key-123";

    await api()
      .post(`/users/${userId}/preferences`)
      .set("Idempotency-Key", key)
      .send(payload)
      .expect(200);

    await api()
      .post(`/users/${userId}/preferences`)
      .set("Idempotency-Key", key)
      .send(payload)
      .expect(200);

    const changes = await prisma.preferenceChange.findMany({ where: { userId } });
    expect(changes).toHaveLength(1);

    const prefs = await prisma.userPreference.findMany({
      where: { userId, notificationType: "marketing_email", channel: "email" },
    });
    expect(prefs).toHaveLength(1);
    expect(prefs[0]?.enabled).toBe(false);
  });

  it("returns 409 when reusing idempotency key with different payload", async () => {
    const key = "idem-key-conflict";

    await api()
      .post(`/users/${userId}/preferences`)
      .set("Idempotency-Key", key)
      .send({
        changes: [
          {
            action: "set_enabled",
            notificationType: "marketing_email",
            channel: "email",
            enabled: false,
          },
        ],
      })
      .expect(200);

    const conflict = await api()
      .post(`/users/${userId}/preferences`)
      .set("Idempotency-Key", key)
      .send({
        changes: [
          {
            action: "set_enabled",
            notificationType: "marketing_email",
            channel: "email",
            enabled: true,
          },
        ],
      })
      .expect(409);

    expect(conflict.body.error).toBe("idempotency_conflict");
  });
});
