import { isUsingFallback, getFallbackCollection, saveFallbackData } from './db';
import { User, IUser } from '../models/User';
import { Topic, ITopic } from '../models/Topic';
import { Quiz, IQuiz } from '../models/Quiz';
import { Flashcard, IFlashcard } from '../models/Flashcard';
import { Roadmap, IRoadmap } from '../models/Roadmap';
import { Note, INote } from '../models/Note';

// Generate mock ObjectId equivalent for offline mode
const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const dbRepository = {
  // === USER OPERATIONS ===
  async findUserByEmail(email: string): Promise<any> {
    if (isUsingFallback) {
      const users = getFallbackCollection('users');
      return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
    }
    return User.findOne({ email: new RegExp(`^${email}$`, 'i') });
  },

  async findUserById(id: string): Promise<any> {
    if (isUsingFallback) {
      const users = getFallbackCollection('users');
      return users.find((u) => u._id === id) || null;
    }
    return User.findById(id);
  },

  async createUser(userData: Partial<IUser>): Promise<any> {
    if (isUsingFallback) {
      const users = getFallbackCollection('users');
      const newUser = {
        _id: generateId(),
        username: userData.username,
        email: userData.email,
        password: userData.password,
        googleId: userData.googleId,
        xp: userData.xp || 0,
        level: userData.level || 1,
        streak: userData.streak || 0,
        badges: userData.badges || [],
        achievements: userData.achievements || [],
        createdAt: new Date(),
      };
      users.push(newUser);
      saveFallbackData();
      return newUser;
    }
    return new User(userData).save();
  },

  async updateUser(id: string, updates: Partial<IUser>): Promise<any> {
    if (isUsingFallback) {
      const users = getFallbackCollection('users');
      const userIdx = users.findIndex((u) => u._id === id);
      if (userIdx === -1) return null;
      
      users[userIdx] = {
        ...users[userIdx],
        ...updates,
        // merge achievements if provided
        achievements: updates.achievements ? [...users[userIdx].achievements, ...updates.achievements] : users[userIdx].achievements,
      };
      
      saveFallbackData();
      return users[userIdx];
    }
    return User.findByIdAndUpdate(id, updates, { new: true });
  },

  async getAllUsers(): Promise<any[]> {
    if (isUsingFallback) {
      return getFallbackCollection('users');
    }
    return User.find().sort({ xp: -1 });
  },

  // === EXPLANATION / TOPIC OPERATIONS ===
  async saveTopic(topicData: Partial<ITopic>): Promise<any> {
    if (isUsingFallback) {
      const topics = getFallbackCollection('topics');
      const newTopic = {
        _id: generateId(),
        ...topicData,
        createdAt: new Date(),
        isBookmarked: false,
      };
      topics.push(newTopic);
      saveFallbackData();
      return newTopic;
    }
    return new Topic(topicData).save();
  },

  async findTopicsByUser(userId: string): Promise<any[]> {
    if (isUsingFallback) {
      const topics = getFallbackCollection('topics');
      return topics.filter((t) => t.user === userId);
    }
    return Topic.find({ user: userId }).sort({ createdAt: -1 });
  },

  async findTopicById(id: string): Promise<any> {
    if (isUsingFallback) {
      const topics = getFallbackCollection('topics');
      return topics.find((t) => t._id === id) || null;
    }
    return Topic.findById(id);
  },

  async updateTopicBookmark(id: string, isBookmarked: boolean): Promise<any> {
    if (isUsingFallback) {
      const topics = getFallbackCollection('topics');
      const topic = topics.find((t) => t._id === id);
      if (!topic) return null;
      topic.isBookmarked = isBookmarked;
      saveFallbackData();
      return topic;
    }
    return Topic.findByIdAndUpdate(id, { isBookmarked }, { new: true });
  },

  // === QUIZ OPERATIONS ===
  async saveQuiz(quizData: Partial<IQuiz>): Promise<any> {
    if (isUsingFallback) {
      const quizzes = getFallbackCollection('quizzes');
      const newQuiz = {
        _id: generateId(),
        ...quizData,
        createdAt: new Date(),
      };
      quizzes.push(newQuiz);
      saveFallbackData();
      return newQuiz;
    }
    return new Quiz(quizData).save();
  },

  async findQuizzesByUser(userId: string): Promise<any[]> {
    if (isUsingFallback) {
      const quizzes = getFallbackCollection('quizzes');
      return quizzes.filter((q) => q.user === userId);
    }
    return Quiz.find({ user: userId }).sort({ createdAt: -1 });
  },

  // === FLASHCARD OPERATIONS ===
  async saveFlashcards(flashcardData: Partial<IFlashcard>): Promise<any> {
    if (isUsingFallback) {
      const flashcards = getFallbackCollection('flashcards');
      
      // Remove any existing flashcards for this user & topic first to avoid duplicates
      const filtered = flashcards.filter(f => !(f.user === flashcardData.user && f.topic.toLowerCase() === flashcardData.topic?.toLowerCase()));
      flashcards.length = 0;
      flashcards.push(...filtered);

      const newFlashcards = {
        _id: generateId(),
        ...flashcardData,
        createdAt: new Date(),
      };
      flashcards.push(newFlashcards);
      saveFallbackData();
      return newFlashcards;
    }
    
    // In real mongodb, delete matching topic flashcards first
    await Flashcard.deleteOne({ user: flashcardData.user, topic: { $regex: new RegExp(`^${flashcardData.topic}$`, 'i') } });
    return new Flashcard(flashcardData).save();
  },

  async findFlashcardsByUser(userId: string): Promise<any[]> {
    if (isUsingFallback) {
      const flashcards = getFallbackCollection('flashcards');
      return flashcards.filter((f) => f.user === userId);
    }
    return Flashcard.find({ user: userId }).sort({ createdAt: -1 });
  },

  async deleteFlashcardById(id: string): Promise<boolean> {
    if (isUsingFallback) {
      const flashcards = getFallbackCollection('flashcards');
      const idx = flashcards.findIndex(f => f._id === id);
      if (idx === -1) return false;
      flashcards.splice(idx, 1);
      saveFallbackData();
      return true;
    }
    const res = await Flashcard.findByIdAndDelete(id);
    return res !== null;
  },

  // === ROADMAP OPERATIONS ===
  async saveRoadmap(roadmapData: Partial<IRoadmap>): Promise<any> {
    if (isUsingFallback) {
      const roadmaps = getFallbackCollection('roadmaps');
      
      // Remove older roadmap on this topic if exists
      const filtered = roadmaps.filter(r => !(r.user === roadmapData.user && r.topic.toLowerCase() === roadmapData.topic?.toLowerCase()));
      roadmaps.length = 0;
      roadmaps.push(...filtered);

      const newRoadmap = {
        _id: generateId(),
        ...roadmapData,
        createdAt: new Date(),
      };
      roadmaps.push(newRoadmap);
      saveFallbackData();
      return newRoadmap;
    }
    await Roadmap.deleteOne({ user: roadmapData.user, topic: { $regex: new RegExp(`^${roadmapData.topic}$`, 'i') } });
    return new Roadmap(roadmapData).save();
  },

  async findRoadmapsByUser(userId: string): Promise<any[]> {
    if (isUsingFallback) {
      const roadmaps = getFallbackCollection('roadmaps');
      return roadmaps.filter((r) => r.user === userId);
    }
    return Roadmap.find({ user: userId }).sort({ createdAt: -1 });
  },

  async updateRoadmapNodeStatus(roadmapId: string, nodeId: string, status: 'locked' | 'unlocked' | 'completed'): Promise<any> {
    if (isUsingFallback) {
      const roadmaps = getFallbackCollection('roadmaps');
      const roadmap = roadmaps.find((r) => r._id === roadmapId);
      if (!roadmap) return null;
      
      const node = roadmap.nodes.find((n: any) => n.id === nodeId);
      if (node) {
        node.status = status;
        
        // Auto-unlock dependencies
        if (status === 'completed') {
          roadmap.nodes.forEach((n: any) => {
            if (n.dependencies.includes(nodeId) && n.status === 'locked') {
              n.status = 'unlocked';
            }
          });
        }
      }
      
      saveFallbackData();
      return roadmap;
    }
    
    const roadmapDoc = await Roadmap.findById(roadmapId);
    if (!roadmapDoc) return null;
    
    const node = roadmapDoc.nodes.find((n) => n.id === nodeId);
    if (node) {
      node.status = status;
      if (status === 'completed') {
        roadmapDoc.nodes.forEach((n) => {
          if (n.dependencies.includes(nodeId) && n.status === 'locked') {
            n.status = 'unlocked';
          }
        });
      }
      await roadmapDoc.save();
    }
    return roadmapDoc;
  },

  // === NOTE OPERATIONS ===
  async saveNote(noteData: Partial<INote>): Promise<any> {
    if (isUsingFallback) {
      const notes = getFallbackCollection('notes');
      const newNote = {
        _id: generateId(),
        ...noteData,
        createdAt: new Date(),
      };
      notes.push(newNote);
      saveFallbackData();
      return newNote;
    }
    return new Note(noteData).save();
  },

  async findNotesByUser(userId: string): Promise<any[]> {
    if (isUsingFallback) {
      const notes = getFallbackCollection('notes');
      return notes.filter((n) => n.user === userId);
    }
    return Note.find({ user: userId }).sort({ createdAt: -1 });
  }
};
