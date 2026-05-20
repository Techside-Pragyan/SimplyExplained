import { Router, Response } from 'express';
import { dbRepository } from '../config/dbRepository';
import { aiService } from '../services/aiService';
import { authMiddleware, AuthRequest } from '../middlewares/authMiddleware';

const router = Router();

// @route   POST /api/quizzes/generate
// @desc    Generate a 5-question quiz for a topic
router.post('/generate', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { topic, subject, difficulty, language } = req.body;

  if (!topic || !subject || !difficulty) {
    res.status(400).json({ message: 'Please specify a topic, subject, and difficulty level.' });
    return;
  }

  try {
    const generatedQuiz = await aiService.generateQuiz(
      topic,
      subject,
      difficulty,
      language || 'English'
    );
    res.json(generatedQuiz);
  } catch (error: any) {
    console.error('Quiz generation error:', error);
    res.status(500).json({ message: 'Error generating quiz. Please try again.' });
  }
});

// @route   POST /api/quizzes/submit
// @desc    Submit quiz score, award XP/achievements, and save quiz record
router.post('/submit', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { topic, subject, difficulty, score, questions, feedback } = req.body;

  if (typeof score !== 'number' || !topic || !subject || !questions) {
    res.status(400).json({ message: 'Missing required quiz submission fields.' });
    return;
  }

  try {
    const userId = req.user!.id;
    const totalQuestions = questions.length;

    // Save quiz results
    const quizResult = await dbRepository.saveQuiz({
      user: userId,
      topic,
      subject,
      difficulty,
      score,
      totalQuestions,
      questions,
      feedback,
    });

    // XP calculation: 10 XP for each correct answer. Perfect score gets +20 XP bonus (50 + 20 = 70 XP)!
    let xpAwarded = score * 10;
    const perfectScore = score === totalQuestions;
    if (perfectScore && totalQuestions > 0) {
      xpAwarded += 20;
    }

    // Update user stats
    const user = await dbRepository.findUserById(userId);
    let didLevelUp = false;
    let newLevel = user.level;
    let achievements = [...(user.achievements || [])];

    if (user) {
      const newXP = user.xp + xpAwarded;
      newLevel = Math.floor(newXP / 100) + 1;
      didLevelUp = newLevel > user.level;

      const updates: any = {
        xp: newXP,
        level: newLevel,
      };

      // Perfect score achievement check
      if (perfectScore) {
        const hasPerfectBadge = achievements.some(a => a.id === 'perfect-score');
        if (!hasPerfectBadge) {
          achievements.push({
            id: 'perfect-score',
            title: 'Perfect Recall 🌟',
            description: 'Scored 100% on a SimplyExplained topic comprehension quiz!',
            unlockedAt: new Date(),
          });
          updates.xp = newXP + 20; // Extra bonus for badge unlock
          xpAwarded += 20;
        }
      }

      // Quiz scholar badge check
      const quizzes = await dbRepository.findQuizzesByUser(userId);
      if (quizzes.length >= 4) { // Including this current one
        const hasScholarBadge = achievements.some(a => a.id === 'quiz-scholar');
        if (!hasScholarBadge) {
          achievements.push({
            id: 'quiz-scholar',
            title: 'Quiz Scholar 🎓',
            description: 'Completed 5 or more topic verification quizzes!',
            unlockedAt: new Date(),
          });
          updates.xp = (updates.xp ?? newXP) + 20;
          xpAwarded += 20;
        }
      }

      if (didLevelUp) {
        achievements.push({
          id: `level-${newLevel}-unlock`,
          title: `Level ${newLevel} Achieved! 🎉`,
          description: `Successfully reached experience tier Level ${newLevel}!`,
          unlockedAt: new Date(),
        });
      }

      updates.achievements = achievements;
      await dbRepository.updateUser(userId, updates);
    }

    res.status(201).json({
      quizResult,
      xpAwarded,
      didLevelUp,
      newLevel,
      achievementsUnlocked: achievements.filter(
        a => new Date(a.unlockedAt).getTime() > Date.now() - 5000
      ),
    });
  } catch (error: any) {
    console.error('Quiz submission error:', error);
    res.status(500).json({ message: 'Error processing quiz submission.' });
  }
});

// @route   GET /api/quizzes
// @desc    Get the student's quiz history
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const quizzes = await dbRepository.findQuizzesByUser(req.user!.id);
    res.json(quizzes);
  } catch (error: any) {
    console.error('Error listing quizzes:', error);
    res.status(500).json({ message: 'Error retrieving quiz history.' });
  }
});

export default router;
