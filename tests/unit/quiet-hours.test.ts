import { describe, expect, it } from "vitest";
import { isWithinQuietHours, parseTimeToMinutes } from "../../src/domain/quiet-hours.js";

describe("quiet hours", () => {
  it("parses HH:mm", () => {
    expect(parseTimeToMinutes("22:00")).toBe(22 * 60);
    expect(parseTimeToMinutes("08:30")).toBe(8 * 60 + 30);
  });

  it("detects overnight interval", () => {
    expect(
      isWithinQuietHours("2026-05-21T21:00:00.000Z", "Europe/Berlin", "22:00", "08:00"),
    ).toBe(true);
    expect(
      isWithinQuietHours("2026-05-21T10:00:00.000Z", "Europe/Berlin", "22:00", "08:00"),
    ).toBe(false);
  });
});
