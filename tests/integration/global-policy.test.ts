import { describe, expect, it } from "vitest";
import { api } from "../helpers.js";

describe("global policies", () => {
  it("denies marketing_sms in EU region", async () => {
    const res = await api()
      .post("/evaluate")
      .send({
        userId: "any-user-policy",
        notificationType: "marketing_sms",
        channel: "sms",
        region: "EU",
        datetime: "2026-05-21T12:00:00.000Z",
      })
      .expect(200);

    expect(res.body).toEqual({
      decision: "deny",
      reason: "blocked_by_global_policy",
    });
  });

  it("allows marketing_sms outside blocked region when preference enabled", async () => {
    const res = await api()
      .post("/evaluate")
      .send({
        userId: "any-user-policy-us",
        notificationType: "marketing_sms",
        channel: "sms",
        region: "US",
        datetime: "2026-05-21T12:00:00.000Z",
      })
      .expect(200);

    expect(res.body.decision).toBe("deny");
    expect(res.body.reason).toBe("blocked_by_default");
  });
});
