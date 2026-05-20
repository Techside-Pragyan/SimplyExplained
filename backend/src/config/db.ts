import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

export let isUsingFallback = false;

// Mock In-Memory / File-based Database for Zero-Friction Local Testing
const FALLBACK_DIR = path.join(__dirname, '../../data');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'db-fallback.json');

// Interface for virtual collections
interface FallbackDB {
  users: any[];
  topics: any[];
  explanations: any[];
  quizzes: any[];
  flashcards: any[];
  roadmaps: any[];
  notes: any[];
  history: any[];
}

let fallbackData: FallbackDB = {
  users: [],
  topics: [],
  explanations: [],
  quizzes: [],
  flashcards: [],
  roadmaps: [],
  notes: [],
  history: [],
};

// Initialize fallback directories and files
export function initFallbackDB() {
  isUsingFallback = true;
  console.log('⚠️ [Database] MongoDB is offline or MONGODB_URI is not set.');
  console.log('⚡ [Database] Initializing self-contained local JSON database fallback!');
  
  try {
    if (!fs.existsSync(FALLBACK_DIR)) {
      fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    }
    
    if (fs.existsSync(FALLBACK_FILE)) {
      const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
      fallbackData = JSON.parse(raw);
      console.log(`💾 [Database] Loaded existing database file with ${fallbackData.users.length} users and ${fallbackData.explanations.length} saved topics.`);
    } else {
      saveFallbackData();
      console.log('💾 [Database] Created fresh local JSON database file.');
    }
  } catch (err) {
    console.error('❌ [Database] Failed to initialize fallback database file:', err);
  }
}

export function saveFallbackData() {
  try {
    if (!fs.existsSync(FALLBACK_DIR)) {
      fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    }
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(fallbackData, null, 2), 'utf-8');
  } catch (err) {
    console.error('❌ [Database] Error saving local database:', err);
  }
}

export const getFallbackCollection = (collection: keyof FallbackDB) => {
  return fallbackData[collection];
};

export const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI;
  
  if (!mongoURI) {
    initFallbackDB();
    return;
  }
  
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 3000 // 3 seconds timeout
    });
    console.log('🚀 [Database] MongoDB connected successfully.');
  } catch (error) {
    console.error('❌ [Database] MongoDB connection failed:', (error as Error).message);
    initFallbackDB();
  }
};
