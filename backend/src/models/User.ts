import { Schema, model, Document } from 'mongoose';

export interface IUser {
  username: string;
  email: string;
  password?: string;
  googleId?: string;
  xp: number;
  level: number;
  streak: number;
  lastActive?: Date;
  badges: string[];
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    unlockedAt: Date;
  }>;
  createdAt: Date;
}

export interface IUserDocument extends IUser, Document {}

const UserSchema = new Schema<IUserDocument>({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String },
  googleId: { type: String },
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  streak: { type: Number, default: 0 },
  lastActive: { type: Date },
  badges: { type: [String], default: [] },
  achievements: [
    {
      id: String,
      title: String,
      description: String,
      unlockedAt: { type: Date, default: Date.now },
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

export const User = model<IUserDocument>('User', UserSchema);
