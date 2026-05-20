import { Schema, model, Document } from 'mongoose';

export interface IStep {
  step: number;
  title: string;
  content: string;
}

export interface ICodeLineExplanation {
  line: number;
  text: string;
}

export interface ICodeBreakdown {
  language: string;
  code: string;
  explanations: ICodeLineExplanation[];
}

export interface ITopic {
  user: string;
  topic: string;
  subject: string;
  difficulty: string;
  style: string;
  content: string;
  analogy: string;
  realLifeExample: string;
  stepByStep: IStep[];
  diagramMermaid: string;
  codeBreakdown?: ICodeBreakdown;
  keyTakeaways: string[];
  followUpPrompts: string[];
  isBookmarked: boolean;
  createdAt: Date;
}

export interface ITopicDocument extends ITopic, Document {}

const TopicSchema = new Schema<ITopicDocument>({
  user: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  subject: { type: String, required: true },
  difficulty: { type: String, required: true },
  style: { type: String, required: true },
  content: { type: String, required: true },
  analogy: { type: String, required: true },
  realLifeExample: { type: String, required: true },
  stepByStep: [
    {
      step: Number,
      title: String,
      content: String,
    },
  ],
  diagramMermaid: { type: String, required: true },
  codeBreakdown: {
    language: String,
    code: String,
    explanations: [
      {
        line: Number,
        text: String,
      },
    ],
  },
  keyTakeaways: { type: [String], default: [] },
  followUpPrompts: { type: [String], default: [] },
  isBookmarked: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const Topic = model<ITopicDocument>('Topic', TopicSchema);
