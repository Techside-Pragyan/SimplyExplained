import { Schema, model, Document } from 'mongoose';

export interface IQuizQuestion {
  question: string;
  type: 'mcq' | 'true_false' | 'fill_blank' | 'coding';
  options?: string[]; // MCQs options
  answer: string;      // Correct answer string
  explanation: string; // Dynamic AI explanation/feedback for correct answer
}

export interface IQuiz {
  user: string;
  topic: string;
  subject: string;
  difficulty: string;
  score: number;
  totalQuestions: number;
  questions: IQuizQuestion[];
  feedback?: string;   // Overall AI feedback for the student's performance
  createdAt: Date;
}

export interface IQuizDocument extends IQuiz, Document {}

const QuizSchema = new Schema<IQuizDocument>({
  user: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  subject: { type: String, required: true },
  difficulty: { type: String, required: true },
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 5 },
  questions: [
    {
      question: { type: String, required: true },
      type: { type: String, enum: ['mcq', 'true_false', 'fill_blank', 'coding'], required: true },
      options: [String],
      answer: { type: String, required: true },
      explanation: { type: String, required: true },
    },
  ],
  feedback: String,
  createdAt: { type: Date, default: Date.now },
});

export const Quiz = model<IQuizDocument>('Quiz', QuizSchema);
