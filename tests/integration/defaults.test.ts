import { afterEach, describe, expect, it } from "vitest";
import { api, cleanupUser, findPreference } from "../helpers.js";

const userId = "test-user-defaults";

describe("defaults for new user", () => {
  afterEach(async () => {
    await cleanupUser(userId);
  });

  it("returns default preferences for a new user", async () => {
    const res = await api().get(`/users/${userId}/preferences`).expect(200);

    expect(res.body.userId).toBe(userId);
    expect(
      findPreference(res.body.preferences, "transactional_email", "email"),
    ).toMatchObject({ enabled: true, source: "default" });
    expect(
      findPreference(res.body.preferences, "marketing_email", "email"),
    ).toMatchObject({ enabled: false, source: "default" });
  });
});
