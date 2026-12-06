import { describe, expect, it } from "vitest";
import { request } from "./helpers.js";

const getHealth = (isReady?: () => boolean) =>
  request({ isReady }, { method: "GET", url: "/api/v1/health" });

describe("GET /api/v1/health", () => {
  it("returns 200 with status ok when the database is ready", async () => {
    const response = await getHealth(() => true);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("returns 503 with exactly status error when the database is not ready", async () => {
    const response = await getHealth(() => false);

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "error" });
  });

  it("returns 503 by default when no database connection exists", async () => {
    const response = await getHealth();

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "error" });
  });
});
