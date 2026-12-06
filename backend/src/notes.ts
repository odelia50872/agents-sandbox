import mongoose from "mongoose";

export const OLD_NOTE_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const cutoff = (now: Date): Date => new Date(now.getTime() - OLD_NOTE_AGE_MS);

const noteSchema = new mongoose.Schema<{ text: string; createdAt: Date }>(
  {
    text: { type: String },
    createdAt: { type: Date, required: true },
  },
  { versionKey: false },
);

export const NoteModel = mongoose.model("Note", noteSchema);

export interface NoteDto {
  id: string;
  text: string;
  createdAt: string;
  deletable: boolean;
}

interface NoteRecord {
  _id: { toString(): string };
  text: string;
  createdAt: Date;
}

export const toNoteDto = (note: NoteRecord, now: Date): NoteDto => ({
  id: note._id.toString(),
  text: note.text,
  createdAt: note.createdAt.toISOString(),
  deletable: note.createdAt.getTime() <= cutoff(now).getTime(),
});
