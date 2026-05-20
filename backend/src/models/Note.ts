import { Schema, model, Document } from 'mongoose';

export interface INote {
  user: string;
  topic: string;
  summaryMarkdown: string;
  keyPoints: string[];
  revisionCheatSheet: string;
  createdAt: Date;
}

export interface INoteDocument extends INote, Document {}

const NoteSchema = new Schema<INoteDocument>({
  user: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  summaryMarkdown: { type: String, required: true },
  keyPoints: { type: [String], default: [] },
  revisionCheatSheet: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const Note = model<INoteDocument>('Note', NoteSchema);
