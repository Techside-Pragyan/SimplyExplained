import { Schema, model, Document } from 'mongoose';

export interface IRoadmapNode {
  id: string;
  title: string;
  description: string;
  duration: string;
  status: 'locked' | 'unlocked' | 'completed';
  dependencies: string[]; // Node IDs
}

export interface IRoadmap {
  user: string;
  topic: string; // The roadmap objective (e.g., "Full-Stack Web Dev")
  nodes: IRoadmapNode[];
  createdAt: Date;
}

export interface IRoadmapDocument extends IRoadmap, Document {}

const RoadmapSchema = new Schema<IRoadmapDocument>({
  user: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  nodes: [
    {
      id: { type: String, required: true },
      title: { type: String, required: true },
      description: { type: String, required: true },
      duration: { type: String, required: true },
      status: { type: String, enum: ['locked', 'unlocked', 'completed'], default: 'locked' },
      dependencies: { type: [String], default: [] },
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

export const Roadmap = model<IRoadmapDocument>('Roadmap', RoadmapSchema);
