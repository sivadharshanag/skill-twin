import express from 'express';
import { authenticate } from '../middleware/auth.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import geminiService from '../services/gemini.service.js';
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
router.post('/complete', authenticate, async (req, res) => {
  try {
    const { skillName, duration, correctAnswers, totalChallenges, mode, sessionId } = req.body;
    
    // Find the skill
    let skill = await Skill.findOne({ name: skillName, userId: req.user.userId });
    
    if (!skill) {
      return res.status(404).json({ message: 'Skill not found' });
    }
    
    // Calculate performance score (0-100)
    const performanceScore = totalChallenges > 0 
      ? Math.round((correctAnswers / totalChallenges) * 100)
      : 50;
    
    // Calculate improvements based on performance and time spent
    const timeBonus = Math.min(duration / 60, 1); // Up to 1 hour = full bonus
    const baseImprovement = performanceScore >= 70 ? 5 : performanceScore >= 50 ? 3 : 1;
    
    const masteryGain = Math.round(baseImprovement * timeBonus * (performanceScore / 100) * 2);
    const confidenceGain = performanceScore >= 60 ? Math.round(baseImprovement * 1.5) : -1;
    const retentionGain = Math.round(timeBonus * 3);
    const stabilityGain = Math.round(timeBonus * 2);
    
    // Update skill metrics (capped at 100)
    const previousMastery = skill.mastery;
    skill.mastery = Math.min(100, skill.mastery + masteryGain);
    skill.confidence = Math.min(100, Math.max(0, skill.confidence + confidenceGain));
    skill.retention = Math.min(100, skill.retention + retentionGain);
    skill.stability = Math.min(100, skill.stability + stabilityGain);
    skill.lastPracticedAt = new Date();
    
    // Update status based on new mastery
    if (skill.mastery >= 70) skill.status = 'strong';
    else if (skill.mastery >= 40) skill.status = 'developing';
    else skill.status = 'weak';
    
    // Add to practice history
    skill.practiceHistory = skill.practiceHistory || [];
    skill.practiceHistory.push({
      date: new Date(),
      duration,
      scoreImprovement: {
        mastery: masteryGain,
        stability: stabilityGain,
        confidence: confidenceGain,
        retention: retentionGain
      },
      activityType: mode || 'practice',
      performanceScore
    });
    
    await skill.save();
    
    // Record activity
    await Activity.create({
      userId: req.user.userId,
      skillId: skill._id,
      type: `${mode || 'practice'}_session`,
      duration,
      description: `Practiced ${skillName} - ${correctAnswers}/${totalChallenges} correct`,
      metadata: {
        mode,
        correctAnswers,
        totalChallenges,
        performanceScore,
        sessionId
      }
    });
    
    // Generate AI feedback
    const aiFeedback = await geminiService.generatePracticeFeedback({
      skillName,
      previousMastery,
      newMastery: skill.mastery,
      performanceScore,
      duration,
      correctAnswers,
      totalChallenges
    });
    
    res.json({
      success: true,
      skill: {
        name: skill.name,
        mastery: skill.mastery,
        confidence: skill.confidence,
        retention: skill.retention,
        stability: skill.stability,
        status: skill.status
      },
      improvements: {
        mastery: masteryGain,
        confidence: confidenceGain,
        retention: retentionGain,
        stability: stabilityGain
      },
      performance: {
        score: performanceScore,
        correct: correctAnswers,
        total: totalChallenges,
        duration
      },
      aiFeedback
    });
  } catch (error) {
    console.error('Error completing practice:', error);
    res.status(500).json({ message: 'Error completing practice', error: error.message });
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
