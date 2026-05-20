import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import authRoutes from './routes/authRoutes';
import topicRoutes from './routes/topicRoutes';
import quizRoutes from './routes/quizRoutes';
import flashcardRoutes from './routes/flashcardRoutes';
import roadmapRoutes from './routes/roadmapRoutes';
import tutorRoutes from './routes/tutorRoutes';
import documentRoutes from './routes/documentRoutes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS with permissive options for local development
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Set JSON size limits to support base64 PDF uploads
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date(), service: 'SimplyExplained API' });
});

// Register routers
app.use('/api/auth', authRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/tutor', tutorRoutes);
app.use('/api/docs', documentRoutes);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('🔥 Server Error Handler:', err);
  res.status(500).json({ message: err.message || 'Internal Server Error.' });
});

// Connect to Database and start listening
const startServer = async () => {
  try {
    await connectDB();
    
    app.listen(PORT, () => {
      console.log(`🚀 [SimplyExplained API] Server running in development mode on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start the SimplyExplained backend server:', error);
  }
};

startServer();
