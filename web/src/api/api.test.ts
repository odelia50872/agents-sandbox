import { afterEach, describe, expect, it, vi } from "vitest";
import { getHealth } from "./api";

const stubFetch = (impl: () => Promise<unknown>) => {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const jsonResponse = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getHealth", () => {
  it("calls GET /api/v1/health", async () => {
    const fetchMock = stubFetch(() => jsonResponse(200, { status: "ok" }));
    await getHealth();
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/health");
  });

  it("returns ok for 200 with status ok", async () => {
    stubFetch(() => jsonResponse(200, { status: "ok" }));
    expect(await getHealth()).toBe("ok");
  });

  it("returns error for 503", async () => {
    stubFetch(() => jsonResponse(503, { status: "error" }));
    expect(await getHealth()).toBe("error");
  });

  it("returns error for 503 even when the body says ok", async () => {
    stubFetch(() => jsonResponse(503, { status: "ok" }));
    expect(await getHealth()).toBe("error");
  });

  it("returns error for another non-200 code", async () => {
    stubFetch(() => jsonResponse(500, { status: "ok" }));
    expect(await getHealth()).toBe("error");
  });

  it("returns error for 200 with another status", async () => {
    stubFetch(() => jsonResponse(200, { status: "degraded" }));
    expect(await getHealth()).toBe("error");
  });

  it("returns error for 200 with an unparseable body", async () => {
    stubFetch(() => Promise.resolve(new Response("not json", { status: 200 })));
    expect(await getHealth()).toBe("error");
  });

  it("returns error for 200 with a null body", async () => {
    stubFetch(() => jsonResponse(200, null));
    expect(await getHealth()).toBe("error");
  });

  it("returns error on network failure", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(await getHealth()).toBe("error");
  });
});
