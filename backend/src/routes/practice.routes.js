import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validatePracticeRequest, validateDates, validatePercentages, sanitizeStrings } from '../middleware/validate.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import geminiService from '../services/gemini.service.js';
import practiceService from '../services/practice.service.js';
import { validate, startPracticeSchema, challengeSchema, submitAnswerSchema, completePracticeSchema } from '../middleware/validation.js';

const router = express.Router();

// Start a new practice session
router.post('/start', authenticate, async (req, res) => {
  try {
    const { skillId, skillName, mode, duration } = req.body;
    
    // Find skill by ID or name
    let skill;
    if (skillId) {
      skill = await Skill.findOne({ _id: skillId, userId: req.user.userId });
    } else if (skillName) {
      skill = await Skill.findOne({ name: skillName, userId: req.user.userId });
    }
    
    if (!skill) {
      // Auto-detect category from skill name
      const detectCategory = (name) => {
        const nameLower = name.toLowerCase();
        if (nameLower.includes('react') || nameLower.includes('vue') || nameLower.includes('angular') || nameLower.includes('html') || nameLower.includes('css')) return 'frontend';
        if (nameLower.includes('node') || nameLower.includes('express') || nameLower.includes('django') || nameLower.includes('spring')) return 'backend';
        if (nameLower.includes('mongo') || nameLower.includes('sql') || nameLower.includes('postgres') || nameLower.includes('redis')) return 'database';
        if (nameLower.includes('algorithm') || nameLower.includes('data structure')) return 'algorithms';
        if (nameLower.includes('aws') || nameLower.includes('azure') || nameLower.includes('gcp')) return 'cloud';
        if (nameLower.includes('docker') || nameLower.includes('kubernetes') || nameLower.includes('ci/cd')) return 'devops';
        if (nameLower.includes('python') || nameLower.includes('java') || nameLower.includes('javascript') || nameLower.includes('typescript') || nameLower.includes('go') || nameLower.includes('rust')) return 'languages';
        if (nameLower.includes('test') || nameLower.includes('jest') || nameLower.includes('cypress')) return 'testing';
        if (nameLower.includes('design') || nameLower.includes('system')) return 'design';
        if (nameLower.includes('mobile') || nameLower.includes('android') || nameLower.includes('ios') || nameLower.includes('react native')) return 'mobile';
        if (nameLower.includes('security') || nameLower.includes('auth')) return 'security';
        if (nameLower.includes('ml') || nameLower.includes('machine learning')) return 'ml';
        if (nameLower.includes('ai') || nameLower.includes('artificial intelligence')) return 'ai';
        return 'other';
      };
      
      // Create the skill if it doesn't exist
      skill = await Skill.create({
        userId: req.user.userId,
        name: skillName || 'Unknown Skill',
        category: detectCategory(skillName),
        mastery: 30,
        stability: 50,
        confidence: 40,
        retention: 60,
        status: 'weak'
      });
    }
    
    // Generate session token for tracking
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    res.json({
      sessionId,
      skill: {
        _id: skill._id,
        name: skill.name,
        mastery: skill.mastery,
        confidence: skill.confidence,
        retention: skill.retention
      },
      mode: mode || 'coding',
      targetDuration: duration || 30,
      startedAt: new Date()
    });
  } catch (error) {
    console.error('Error starting practice:', error);
    res.status(500).json({ message: 'Error starting practice', error: error.message });
  }
});

// Get a challenge for a skill
router.post('/challenge', authenticate, async (req, res) => {
  try {
    const { skillName, difficulty, mode } = req.body;
    
    // Find user's skill to determine appropriate difficulty
    const skill = await Skill.findOne({ name: skillName, userId: req.user.userId });
    const currentMastery = skill?.mastery || 30;
    
    // Auto-adjust difficulty based on mastery if not specified
    let challengeDifficulty = difficulty;
    if (!challengeDifficulty) {
      if (currentMastery < 40) challengeDifficulty = 'beginner';
      else if (currentMastery < 70) challengeDifficulty = 'intermediate';
      else challengeDifficulty = 'advanced';
    }
    
    // Generate challenge using Gemini AI
    const challenge = await geminiService.generateChallenge({
      skillName,
      difficulty: challengeDifficulty,
      mode: mode || 'coding',
      currentMastery
    });
    
    res.json({
      challenge,
      skill: skillName,
      difficulty: challengeDifficulty,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Error generating challenge:', error);
    res.status(500).json({ message: 'Error generating challenge', error: error.message });
  }
});

// Submit an answer and get feedback
router.post('/submit', authenticate, async (req, res) => {
  try {
    const { skillName, challengeType, userAnswer, expectedAnswer, challenge } = req.body;
    
    // Use AI to evaluate the answer
    const evaluation = await geminiService.evaluateAnswer({
      skillName,
      challengeType,
      challenge,
      userAnswer,
      expectedAnswer
    });
    
    res.json({
      correct: evaluation.correct,
      score: evaluation.score,
      feedback: evaluation.feedback,
      hints: evaluation.hints,
      explanation: evaluation.explanation
    });
  } catch (error) {
    console.error('Error evaluating answer:', error);
    res.status(500).json({ message: 'Error evaluating answer', error: error.message });
  }
});

// Complete a practice session
router.post('/complete', authenticate, sanitizeStrings, validateDates, validatePercentages, async (req, res) => {
  try {
    const { skillName, duration, correctAnswers, totalChallenges, mode, sessionId } = req.body;
    
    // Validation
    if (!skillName) {
      return res.status(400).json({
        success: false,
        error: 'Skill name is required'
      });
    }
    
    if (duration && (duration < 0 || duration > 480)) {
      return res.status(400).json({
        success: false,
        error: 'Duration must be between 0 and 480 minutes'
      });
    }
    
    // Use centralized practice service to process results
    const result = await practiceService.processPracticeResult(
      req.user.userId,
      skillName,
      {
        correctCount: correctAnswers || 0,
        totalCount: totalChallenges || 0,
        duration: duration || 0,
        mode: mode || 'practice'
      }
    );
    
    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Error completing practice:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error completing practice', 
      error: error.message 
    });
  }
});

// Get practice history for a skill
router.get('/history/:skillName', authenticate, async (req, res) => {
  try {
    const skill = await Skill.findOne({ 
      name: req.params.skillName, 
      userId: req.user.userId 
    });
    
    if (!skill) {
      return res.status(404).json({ message: 'Skill not found' });
    }
    
    const activities = await Activity.find({
      skillId: skill._id,
      userId: req.user.userId
    }).sort({ createdAt: -1 }).limit(20);
    
    res.json({
      skill: {
        name: skill.name,
        mastery: skill.mastery,
        lastPracticedAt: skill.lastPracticedAt
      },
      practiceHistory: skill.practiceHistory || [],
      recentActivities: activities
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ message: 'Error fetching history', error: error.message });
  }
});

export default router;
