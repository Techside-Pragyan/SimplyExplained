import { Schema, model, Document } from 'mongoose';

export interface ICard {
  question: string;
  answer: string;
  category?: string;
}

export interface IFlashcard {
  user: string;
  topic: string;
  cards: ICard[];
  createdAt: Date;
}

export interface IFlashcardDocument extends IFlashcard, Document {}

const FlashcardSchema = new Schema<IFlashcardDocument>({
  user: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  cards: [
    {
      question: { type: String, required: true },
      answer: { type: String, required: true },
      category: String,
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

export const Flashcard = model<IFlashcardDocument>('Flashcard', FlashcardSchema);
