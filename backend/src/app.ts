import Fastify, { type FastifyInstance } from "fastify";
import { isDbReady } from "./db.js";
import { NoteModel, toNoteDto } from "./notes.js";

export const API_PREFIX = "/api/v1";

export type ReadinessFn = () => boolean;
export type Clock = () => Date;

export interface AppOptions {
  isReady?: ReadinessFn;
  clock?: Clock;
}

const systemClock: Clock = () => new Date();

const extractText = (body: unknown): string | undefined => {
  const text = (body as { text?: unknown } | null | undefined)?.text;
  return typeof text === "string" ? text : undefined;
};

export const buildApp = ({
  isReady = isDbReady,
  clock = systemClock,
}: AppOptions = {}): FastifyInstance => {
  const app = Fastify({ logger: false });

  app.register(
    async (api) => {
      api.get("/health", async (_request, reply) =>
        isReady()
          ? { status: "ok" as const }
          : reply.code(503).send({ status: "error" as const }),
      );

      api.get("/notes", async () => {
        const notes = await NoteModel.find().sort({ createdAt: -1, _id: -1 }).lean();
        const now = clock();
        return notes.map((note) => toNoteDto(note, now));
      });

      api.post("/notes", async (request, reply) => {
        const text = extractText(request.body);
        if (text === undefined) return reply.code(400).send();
        const now = clock();
        const note = await NoteModel.create({ text, createdAt: now });
        return reply.code(201).send(toNoteDto(note, now));
      });
    },
    { prefix: API_PREFIX },
  );

  return app;
};
