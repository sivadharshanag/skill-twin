import express from 'express';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get user profile (authenticated)
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user profile (authenticated)
router.put('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: req.body },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Complete onboarding (authenticated)
router.post('/onboarding', authenticate, async (req, res) => {
  try {
    const { targetRole, hoursPerDay, targetWeeks, experienceLevel } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      {
        $set: {
          'onboarding.completed': true,
          'onboarding.targetRole': targetRole,
          'onboarding.hoursPerDay': hoursPerDay,
          'onboarding.targetWeeks': targetWeeks,
          'onboarding.experienceLevel': experienceLevel
        }
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Log activity
    await Activity.create({
      userId: user._id,
      type: 'milestone',
      action: 'Completed onboarding',
      impact: `Target: ${targetRole}`
    });
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recent activities (authenticated)
router.get('/activities', authenticate, async (req, res) => {
  try {
    const activities = await Activity.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Recalculate readiness score (authenticated)
router.post('/recalculate-readiness', authenticate, async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.user.userId });
    
    if (skills.length === 0) {
      return res.json({ readinessScore: 0, riskLevel: 'high' });
    }
    
    // Calculate weighted average (mastery and confidence weighted higher)
    let totalScore = 0;
    skills.forEach(skill => {
      const skillScore = (skill.mastery * 0.35) + (skill.confidence * 0.30) + 
                        (skill.stability * 0.20) + (skill.retention * 0.15);
      totalScore += skillScore;
    });
    
    const readinessScore = Math.round(totalScore / skills.length);
    
    // Determine risk level
    let riskLevel = 'high';
    if (readinessScore >= 70) riskLevel = 'low';
    else if (readinessScore >= 50) riskLevel = 'medium';
    
    // Update user
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { readinessScore, riskLevel } },
      { new: true }
    );
    
    res.json({ readinessScore, riskLevel, user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
