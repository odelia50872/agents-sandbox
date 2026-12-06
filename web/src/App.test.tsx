import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";
import * as api from "./api/api";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

const stubFetchResponse = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));

const notesHeading = () => screen.queryByRole("heading", { name: "Notes" });
const healthHeading = () => screen.queryByRole("heading", { name: "Health" });

describe("routing", () => {
  it("renders the notes placeholder at /", () => {
    renderAt("/");
    expect(notesHeading()).not.toBeNull();
    expect(healthHeading()).toBeNull();
  });

  it("renders the health screen at /health", async () => {
    vi.spyOn(api, "getHealth").mockResolvedValue("ok");
    renderAt("/health");
    expect(healthHeading()).not.toBeNull();
    expect(notesHeading()).toBeNull();
    await screen.findByTestId("health-status");
  });

  it("redirects an unknown path to the notes placeholder", () => {
    renderAt("/unknown");
    expect(notesHeading()).not.toBeNull();
    expect(healthHeading()).toBeNull();
  });

  it("renders a link to each screen and navigates with them", async () => {
    vi.spyOn(api, "getHealth").mockResolvedValue("ok");
    renderAt("/");
    fireEvent.click(screen.getByRole("link", { name: "Health" }));
    expect(healthHeading()).not.toBeNull();
    await screen.findByTestId("health-status");
    fireEvent.click(screen.getByRole("link", { name: "Notes" }));
    expect(notesHeading()).not.toBeNull();
    expect(healthHeading()).toBeNull();
  });
});

describe("health screen", () => {
  it("shows OK when the API reports ok", async () => {
    vi.spyOn(api, "getHealth").mockResolvedValue("ok");
    renderAt("/health");
    expect((await screen.findByTestId("health-status")).textContent).toBe("OK");
  });

  it("shows non-OK when the API reports error (503)", async () => {
    vi.spyOn(api, "getHealth").mockResolvedValue("error");
    renderAt("/health");
    expect((await screen.findByTestId("health-status")).textContent).toBe("Not OK");
  });

  it("shows non-OK on network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    renderAt("/health");
    expect((await screen.findByTestId("health-status")).textContent).toBe("Not OK");
  });

  it("shows OK end to end for a 200 ok response", async () => {
    stubFetchResponse(200, { status: "ok" });
    renderAt("/health");
    expect((await screen.findByTestId("health-status")).textContent).toBe("OK");
  });

  it("shows non-OK end to end for a 503 response", async () => {
    stubFetchResponse(503, { status: "error" });
    renderAt("/health");
    expect((await screen.findByTestId("health-status")).textContent).toBe("Not OK");
  });
});
