import type { FastifyPluginAsync } from "fastify";
import { NoteModel, toNoteDto } from "./notes.js";

export interface NotesRoutesOptions {
  clock: () => Date;
}

const extractText = (body: unknown): string | undefined => {
  const text = (body as { text?: unknown } | null | undefined)?.text;
  return typeof text === "string" ? text : undefined;
};

export const notesRoutes: FastifyPluginAsync<NotesRoutesOptions> = async (api, { clock }) => {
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
};
