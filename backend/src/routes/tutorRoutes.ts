import { Router, Response } from 'express';
import { aiService } from '../services/aiService';
import { authMiddleware, AuthRequest } from '../middlewares/authMiddleware';

const router = Router();

// @route   POST /api/tutor/chat
// @desc    Interact with Aegis, the AI Study Tutor
router.post('/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { chatHistory, message, topic, language } = req.body;

  if (!message || !topic) {
    res.status(400).json({ message: 'Tutor chat requires a question message and a context topic.' });
    return;
  }

  try {
    const history = chatHistory || [];
    
    // Call Gemini AI Tutor responder
    const response = await aiService.generateTutorResponse(
      history,
      message,
      topic,
      language || 'English'
    );

    res.json(response);
  } catch (error: any) {
    console.error('Tutor chat response error:', error);
    res.status(500).json({ message: 'Tutor response synthesis failed.' });
  }
});

export default router;
