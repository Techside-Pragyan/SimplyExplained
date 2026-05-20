import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbRepository } from '../config/dbRepository';
import { authMiddleware, AuthRequest } from '../middlewares/authMiddleware';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'simply_secret_key_12345';

// Helper to sign JWT
const generateToken = (user: any) => {
  return jwt.sign(
    { id: user._id || user.id, username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Helper to update streaks and calculate active achievements
const handleStreakAndAchievements = async (user: any) => {
  const updates: any = {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastActiveDate = user.lastActive ? new Date(user.lastActive) : null;
  if (lastActiveDate) {
    lastActiveDate.setHours(0, 0, 0, 0);
  }

  // Update last active time
  updates.lastActive = new Date();

  // Streak calculations
  if (!lastActiveDate) {
    // First time logging in or active
    updates.streak = 1;
  } else {
    const diffTime = today.getTime() - lastActiveDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Consecutive day!
      updates.streak = user.streak + 1;
    } else if (diffDays > 1) {
      // Streak broken, reset
      updates.streak = 1;
    }
  }

  // Determine achievements to unlock based on current stats
  const achievements = [...(user.achievements || [])];
  const activeStreak = updates.streak ?? user.streak;
  const currentXP = user.xp;
  const currentLevel = user.level;

  const checkAndAddAchievement = (id: string, title: string, description: string) => {
    if (!achievements.some((a) => a.id === id)) {
      achievements.push({
        id,
        title,
        description,
        unlockedAt: new Date(),
      });
      
      // Award 20 bonus XP for unlocking an achievement!
      updates.xp = (updates.xp ?? currentXP) + 20;
    }
  };

  // Check achievement criteria
  checkAndAddAchievement('first-step', 'First Steps 🚀', 'Created an account and logged in to SimplyExplained!');
  
  if (activeStreak >= 3) {
    checkAndAddAchievement('streak-3', 'Consistent Scholar 🔥', 'Maintained a 3-day active study streak!');
  }
  if (activeStreak >= 7) {
    checkAndAddAchievement('streak-7', 'Unstoppable Mind ⚡', 'Maintained a 7-day active study streak!');
  }
  if (currentXP >= 100) {
    checkAndAddAchievement('xp-100', 'Centurion Learner 🧠', 'Earned over 100 total study XP!');
  }
  if (currentLevel >= 5) {
    checkAndAddAchievement('level-5', 'Academic Elite 🏆', 'Climbed all the way to Level 5!');
  }

  updates.achievements = achievements;

  // Save changes
  const updatedUser = await dbRepository.updateUser(user._id || user.id, updates);
  return updatedUser;
};

// @route   POST /api/auth/register
// @desc    Register a new student
router.post('/register', async (req: AuthRequest, res: Response) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    res.status(400).json({ message: 'Please provide all required fields.' });
    return;
  }

  try {
    const userExists = await dbRepository.findUserByEmail(email);
    if (userExists) {
      res.status(400).json({ message: 'User with this email already exists.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await dbRepository.createUser({
      username,
      email,
      password: hashedPassword,
      xp: 0,
      level: 1,
      streak: 0,
      badges: [],
      achievements: [],
    });

    const populatedUser = await handleStreakAndAchievements(newUser);
    const token = generateToken(populatedUser);

    res.status(201).json({
      token,
      user: {
        id: populatedUser._id || populatedUser.id,
        username: populatedUser.username,
        email: populatedUser.email,
        xp: populatedUser.xp,
        level: populatedUser.level,
        streak: populatedUser.streak,
        badges: populatedUser.badges,
        achievements: populatedUser.achievements,
      },
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server registration error. Please try again.' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate student & get token
router.post('/login', async (req: AuthRequest, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: 'Please enter all fields.' });
    return;
  }

  try {
    const user = await dbRepository.findUserByEmail(email);
    if (!user) {
      res.status(400).json({ message: 'Invalid credentials.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(400).json({ message: 'Invalid credentials.' });
      return;
    }

    const populatedUser = await handleStreakAndAchievements(user);
    const token = generateToken(populatedUser);

    res.json({
      token,
      user: {
        id: populatedUser._id || populatedUser.id,
        username: populatedUser.username,
        email: populatedUser.email,
        xp: populatedUser.xp,
        level: populatedUser.level,
        streak: populatedUser.streak,
        badges: populatedUser.badges,
        achievements: populatedUser.achievements,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server login error.' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current student context
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await dbRepository.findUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ message: 'Student profile not found.' });
      return;
    }

    const populatedUser = await handleStreakAndAchievements(user);

    res.json({
      id: populatedUser._id || populatedUser.id,
      username: populatedUser.username,
      email: populatedUser.email,
      xp: populatedUser.xp,
      level: populatedUser.level,
      streak: populatedUser.streak,
      badges: populatedUser.badges,
      achievements: populatedUser.achievements,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error retrieving profile.' });
  }
});

// @route   POST /api/auth/xp
// @desc    Award XP and recalculate level/achievements
router.post('/xp', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { xpToAdd } = req.body;

  if (typeof xpToAdd !== 'number' || xpToAdd <= 0) {
    res.status(400).json({ message: 'XP to add must be a positive number.' });
    return;
  }

  try {
    const user = await dbRepository.findUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ message: 'Student not found.' });
      return;
    }

    const newXP = user.xp + xpToAdd;
    
    // Level up calculation: every 100 XP is a level
    const newLevel = Math.floor(newXP / 100) + 1;
    const didLevelUp = newLevel > user.level;

    const updates: any = {
      xp: newXP,
      level: newLevel,
    };

    if (didLevelUp) {
      // Award level up badge/achievement
      const achievements = [...(user.achievements || [])];
      achievements.push({
        id: `level-${newLevel}-unlock`,
        title: `Level ${newLevel} Achieved! 🎉`,
        description: `Successfully reached experience tier Level ${newLevel}!`,
        unlockedAt: new Date(),
      });
      updates.achievements = achievements;
    }

    const updatedUser = await dbRepository.updateUser(req.user!.id, updates);
    const fullyProcessedUser = await handleStreakAndAchievements(updatedUser);

    res.json({
      xp: fullyProcessedUser.xp,
      level: fullyProcessedUser.level,
      didLevelUp,
      achievements: fullyProcessedUser.achievements,
    });
  } catch (error: any) {
    console.error('Error updating XP:', error);
    res.status(500).json({ message: 'Error updating XP.' });
  }
});

export default router;
