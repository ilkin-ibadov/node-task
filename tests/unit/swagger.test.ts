import { describe, expect, it } from "vitest";
import { api } from "../helpers.js";

describe("swagger", () => {
  it("serves OpenAPI JSON", async () => {
    const res = await api().get("/api-docs/openapi.json").expect(200);
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.paths["/evaluate"]).toBeDefined();
  });

  it("serves Swagger UI", async () => {
    const res = await api().get("/api-docs/").expect(200);
    expect(res.text).toContain("swagger");
  });
});
