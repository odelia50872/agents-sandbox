import type { FastifyPluginAsync } from "fastify";
import { isObjectIdOrHexString } from "mongoose";
import { cutoff, NoteModel, toNoteDto } from "./notes.js";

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

  api.delete<{ Params: { id: string } }>("/notes/:id", async (request, reply) => {
    const { id } = request.params;
    if (!isObjectIdOrHexString(id)) return reply.code(404).send();
    const deleted = await NoteModel.findOneAndDelete({
      _id: id,
      createdAt: { $lte: cutoff(clock()) },
    });
    if (deleted) return reply.code(204).send();
    const exists = await NoteModel.exists({ _id: id });
    return reply.code(exists ? 409 : 404).send();
  });
};
