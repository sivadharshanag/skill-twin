import express from 'express';
import Skill from '../models/Skill.model.js';
import User from '../models/User.model.js';
import Activity from '../models/Activity.model.js';
import { validate, createSkillSchema, practiceSkillSchema } from '../middleware/validation.js';
import skillDecayService from '../services/skillDecay.service.js';

const router = express.Router();

// Phase 2.2: Get decaying skills for a user
router.get('/:userId/decaying', async (req, res) => {
  try {
    const decayingSkills = await skillDecayService.getDecayingSkills(req.params.userId);
    const summary = await skillDecayService.getDecaySummary(req.params.userId);
    
    res.json({
      skills: decayingSkills,
      summary
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all skills for a user
router.get('/:userId', async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.params.userId }).sort({ name: 1 });
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single skill
router.get('/:userId/:skillId', async (req, res) => {
  try {
    const skill = await Skill.findOne({ 
      _id: req.params.skillId, 
      userId: req.params.userId 
    });
    
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    
    res.json(skill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Practice a skill (simulate learning)
router.post('/practice/:userId/:skillId', validate(practiceSkillSchema), async (req, res) => {
  try {
    const { activityType = 'quiz', duration = 30, performance = 'good' } = req.body;
    
    const skill = await Skill.findOne({ 
      _id: req.params.skillId, 
      userId: req.params.userId 
    });
    
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    
    // Calculate improvements based on performance
    let improvements = { mastery: 0, stability: 0, confidence: 0, retention: 0 };
    
    switch (performance) {
      case 'excellent':
        improvements = {
          mastery: Math.random() * 5 + 3,      // 3-8%
          stability: Math.random() * 4 + 2,    // 2-6%
          confidence: Math.random() * 6 + 4,   // 4-10%
          retention: Math.random() * 4 + 2     // 2-6%
        };
        break;
      case 'good':
        improvements = {
          mastery: Math.random() * 3 + 2,      // 2-5%
          stability: Math.random() * 3 + 1,    // 1-4%
          confidence: Math.random() * 4 + 2,   // 2-6%
          retention: Math.random() * 3 + 1     // 1-4%
        };
        break;
      case 'average':
        improvements = {
          mastery: Math.random() * 2 + 1,      // 1-3%
          stability: Math.random() * 2,        // 0-2%
          confidence: Math.random() * 2 + 1,   // 1-3%
          retention: Math.random() * 2         // 0-2%
        };
        break;
      case 'poor':
        improvements = {
          mastery: Math.random() * 1,          // 0-1%
          stability: -Math.random() * 2,       // -2-0%
          confidence: -Math.random() * 3,      // -3-0%
          retention: Math.random() * 1         // 0-1%
        };
        break;
    }
    
    // Apply improvements with caps
    const previousValues = {
      mastery: skill.mastery,
      stability: skill.stability,
      confidence: skill.confidence,
      retention: skill.retention
    };
    
    skill.mastery = Math.min(100, Math.max(0, skill.mastery + improvements.mastery));
    skill.stability = Math.min(100, Math.max(0, skill.stability + improvements.stability));
    skill.confidence = Math.min(100, Math.max(0, skill.confidence + improvements.confidence));
    skill.retention = Math.min(100, Math.max(0, skill.retention + improvements.retention));
    
    // Round values
    skill.mastery = Math.round(skill.mastery * 10) / 10;
    skill.stability = Math.round(skill.stability * 10) / 10;
    skill.confidence = Math.round(skill.confidence * 10) / 10;
    skill.retention = Math.round(skill.retention * 10) / 10;
    
    // Add to practice history
    skill.practiceHistory.push({
      date: new Date(),
      duration,
      scoreImprovement: {
        mastery: Math.round((skill.mastery - previousValues.mastery) * 10) / 10,
        stability: Math.round((skill.stability - previousValues.stability) * 10) / 10,
        confidence: Math.round((skill.confidence - previousValues.confidence) * 10) / 10,
        retention: Math.round((skill.retention - previousValues.retention) * 10) / 10
      },
      activityType
    });
    
    skill.lastPracticed = new Date();
    await skill.save();
    
    // Update user's total learning hours
    await User.findByIdAndUpdate(req.params.userId, {
      $inc: { totalLearningHours: duration / 60 }
    });
    
    // Log activity
    await Activity.create({
      userId: req.params.userId,
      type: 'practice',
      action: `Completed ${activityType} for ${skill.name}`,
      details: {
        skillName: skill.name,
        previousValue: Math.round((previousValues.mastery + previousValues.confidence) / 2),
        newValue: Math.round((skill.mastery + skill.confidence) / 2),
        improvement: Math.round((skill.mastery - previousValues.mastery + skill.confidence - previousValues.confidence) / 2)
      },
      impact: `+${Math.round(skill.mastery - previousValues.mastery)}% mastery, +${Math.round(skill.confidence - previousValues.confidence)}% confidence`
    });
    
    // Generate AI feedback
    const aiFeedback = generateAIFeedback(skill, previousValues, improvements, performance);
    
    res.json({ 
      skill, 
      improvements: {
        mastery: Math.round((skill.mastery - previousValues.mastery) * 10) / 10,
        stability: Math.round((skill.stability - previousValues.stability) * 10) / 10,
        confidence: Math.round((skill.confidence - previousValues.confidence) * 10) / 10,
        retention: Math.round((skill.retention - previousValues.retention) * 10) / 10
      },
      aiFeedback
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate AI feedback based on practice results
function generateAIFeedback(skill, previousValues, improvements, performance) {
  const observations = [];
  const advice = [];
  
  // Mastery feedback
  if (skill.mastery >= 70) {
    observations.push(`Your ${skill.name} mastery is now in the strong range at ${Math.round(skill.mastery)}%.`);
  } else if (skill.mastery >= 50) {
    observations.push(`Your ${skill.name} mastery is developing well at ${Math.round(skill.mastery)}%.`);
    advice.push('Continue consistent practice to reach mastery.');
  } else {
    observations.push(`Your ${skill.name} needs more focused practice. Currently at ${Math.round(skill.mastery)}%.`);
    advice.push('Try breaking down complex concepts into smaller chunks.');
  }
  
  // Confidence feedback
  if (skill.confidence < skill.mastery - 15) {
    observations.push(`Your confidence (${Math.round(skill.confidence)}%) lags behind your mastery. This suggests hesitation under pressure.`);
    advice.push('Practice with timed challenges to build confidence.');
  } else if (skill.confidence > skill.mastery) {
    observations.push(`Great confidence levels! You believe in your ${skill.name} abilities.`);
  }
  
  // Performance-based feedback
  if (performance === 'excellent') {
    observations.push('Excellent performance! Your practice session was highly effective.');
  } else if (performance === 'poor') {
    observations.push('This session was challenging. Consider reviewing fundamentals.');
    advice.push('Take a short break and try easier exercises first.');
  }
  
  return {
    observation: observations.join(' '),
    impact: `Your ${skill.name} improved by ${Math.round(improvements.mastery + improvements.confidence)}% overall this session.`,
    advice: advice.length > 0 ? advice.join(' ') : 'Keep up the great work!'
  };
}

// Update skill manually
router.put('/:userId/:skillId', async (req, res) => {
  try {
    const skill = await Skill.findOneAndUpdate(
      { _id: req.params.skillId, userId: req.params.userId },
      { $set: req.body },
      { new: true }
    );
    
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    
    res.json(skill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a new skill
router.post('/:userId', async (req, res) => {
  try {
    const skill = await Skill.create({
      userId: req.params.userId,
      ...req.body
    });
    
    await Activity.create({
      userId: req.params.userId,
      type: 'skill_update',
      action: `Added new skill: ${skill.name}`,
      impact: 'New skill tracked'
    });
    
    res.status(201).json(skill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get skill statistics
router.get('/stats/:userId', async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.params.userId });
    
    const stats = {
      total: skills.length,
      strong: skills.filter(s => s.status === 'strong').length,
      developing: skills.filter(s => s.status === 'developing').length,
      weak: skills.filter(s => s.status === 'weak').length,
      avgMastery: Math.round(skills.reduce((sum, s) => sum + s.mastery, 0) / skills.length) || 0,
      avgConfidence: Math.round(skills.reduce((sum, s) => sum + s.confidence, 0) / skills.length) || 0,
      avgStability: Math.round(skills.reduce((sum, s) => sum + s.stability, 0) / skills.length) || 0,
      avgRetention: Math.round(skills.reduce((sum, s) => sum + s.retention, 0) / skills.length) || 0
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
