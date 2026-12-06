import { describe, expect, it } from "vitest";
import { cutoff, OLD_NOTE_AGE_MS } from "../src/notes.js";
import { request, useMemoryMongo } from "./helpers.js";

useMemoryMongo();

const NOW = new Date("2026-12-06T10:15:30.123Z");
const atClock = (date: Date) => ({ clock: () => date });
const createNote = (payload: unknown, date: Date = NOW) =>
  request(atClock(date), { method: "POST", url: "/api/v1/notes", payload });
const listNotes = (date: Date = NOW) =>
  request(atClock(date), { method: "GET", url: "/api/v1/notes" });
const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe("OLD_NOTE_AGE_MS and cutoff", () => {
  it("defines the rule once as 7 days and a pure cutoff(now)", () => {
    expect(OLD_NOTE_AGE_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(cutoff(NOW).getTime()).toBe(NOW.getTime() - OLD_NOTE_AGE_MS);
  });
});

describe("POST /api/v1/notes", () => {
  it("returns 201 with the created note", async () => {
    const response = await createNote({ text: "hello" });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ text: "hello" });
  });

  it("returns exactly id, text, createdAt, deletable with a 24 char hex id", async () => {
    const note = (await createNote({ text: "hello" })).json();

    expect(Object.keys(note).sort()).toEqual(["createdAt", "deletable", "id", "text"]);
    expect(note.id).toMatch(/^[0-9a-f]{24}$/);
    expect(note).not.toHaveProperty("_id");
    expect(note).not.toHaveProperty("__v");
  });

  it("persists the note so a separate GET returns the same id, text and createdAt", async () => {
    const created = (await createNote({ text: "persist me" })).json();
    const listed = (await listNotes()).json();

    expect(listed).toEqual([created]);
  });

  it.each([{}, { text: 123 }, { text: null }, { text: { a: 1 } }, { text: ["a"] }])(
    "returns 400 for body %j",
    async (payload) => {
      const response = await createNote(payload);

      expect(response.statusCode).toBe(400);
      expect((await listNotes()).json()).toEqual([]);
    },
  );

  it.each(["", "   ", "  padded text \n"])("stores string %j as sent with 201", async (text) => {
    const response = await createNote({ text });

    expect(response.statusCode).toBe(201);
    expect(response.json().text).toBe(text);
    expect((await listNotes()).json()[0].text).toBe(text);
  });

  it("assigns createdAt from the injected clock as ISO 8601 UTC with milliseconds", async () => {
    const note = (await createNote({ text: "x" })).json();

    expect(note.createdAt).toBe("2026-12-06T10:15:30.123Z");
  });

  it("ignores client supplied id, createdAt and deletable", async () => {
    const note = (
      await createNote({
        text: "x",
        id: "ffffffffffffffffffffffff",
        createdAt: "2000-01-01T00:00:00.000Z",
        deletable: true,
      })
    ).json();

    expect(note.id).not.toBe("ffffffffffffffffffffffff");
    expect(note.createdAt).toBe(NOW.toISOString());
    expect(note.deletable).toBe(false);
  });

  it("returns deletable false for a new note in POST and GET", async () => {
    const created = (await createNote({ text: "x" })).json();
    const listed = (await listNotes()).json();

    expect(created.deletable).toBe(false);
    expect(listed[0].deletable).toBe(false);
  });
});

describe("GET /api/v1/notes", () => {
  it("returns 200 and an empty array when no notes exist", async () => {
    const response = await listNotes();

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it("orders by createdAt descending", async () => {
    await createNote({ text: "oldest" }, ago(3000));
    await createNote({ text: "newest" }, ago(1000));
    await createNote({ text: "middle" }, ago(2000));

    const texts = (await listNotes()).json().map((n: { text: string }) => n.text);

    expect(texts).toEqual(["newest", "middle", "oldest"]);
  });

  it("breaks createdAt ties by id descending", async () => {
    const first = (await createNote({ text: "a" })).json();
    const second = (await createNote({ text: "b" })).json();
    const third = (await createNote({ text: "c" })).json();

    const ids = (await listNotes()).json().map((n: { id: string }) => n.id);

    expect(ids).toEqual([third.id, second.id, first.id].sort().reverse());
  });

  it("computes deletable at response time around the 7 day boundary", async () => {
    await createNote({ text: "boundary" }, NOW);
    const listAt = (offset: number) => listNotes(new Date(NOW.getTime() + offset));

    expect((await listAt(OLD_NOTE_AGE_MS - 1)).json()[0].deletable).toBe(false);
    expect((await listAt(OLD_NOTE_AGE_MS)).json()[0].deletable).toBe(true);
    expect((await listAt(OLD_NOTE_AGE_MS + 1)).json()[0].deletable).toBe(true);
  });
});
