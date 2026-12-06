import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const getHealth = (isReady: () => boolean) => {
  const app = buildApp({ isReady });
  return app.inject({ method: "GET", url: "/api/v1/health" }).finally(() => app.close());
};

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
    const app = buildApp();
    const response = await app.inject({ method: "GET", url: "/api/v1/health" });
    await app.close();

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "error" });
  });
});
