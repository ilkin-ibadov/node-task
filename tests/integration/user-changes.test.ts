import { afterEach, describe, expect, it } from "vitest";
import { api, cleanupUser, findPreference } from "../helpers.js";

const userId = "test-user-changes";

describe("user preference changes", () => {
  afterEach(async () => {
    await cleanupUser(userId);
  });

  it("allows disabling marketing email while keeping transactional email", async () => {
    await api()
      .post(`/users/${userId}/preferences`)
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

    const res = await api().get(`/users/${userId}/preferences`).expect(200);

    expect(
      findPreference(res.body.preferences, "marketing_email", "email"),
    ).toMatchObject({ enabled: false, source: "user" });
    expect(
      findPreference(res.body.preferences, "transactional_email", "email"),
    ).toMatchObject({ enabled: true, source: "default" });
  });
});
