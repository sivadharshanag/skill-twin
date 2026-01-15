import express from 'express';
import { authenticate } from '../middleware/auth.js';
import LearningProgress from '../models/LearningProgress.model.js';
import Skill from '../models/Skill.model.js';
import { getResourcesForSkill, getSupportedSkills } from '../data/learningResources.js';
import geminiService from '../services/gemini.service.js';

const router = express.Router();

// Get learning guide for a skill (resources + user progress)
router.get('/:skillName', authenticate, async (req, res) => {
  try {
    const { skillName } = req.params;
    const userId = req.user.userId;
    
    // Get pre-built resources or generate with AI
    let resources = getResourcesForSkill(skillName);
    let isAIGenerated = false;
    
    if (!resources) {
      // Fallback to AI-generated resources
      try {
        resources = await geminiService.generateLearningResources(skillName);
        isAIGenerated = true;
      } catch (error) {
        console.error('AI resource generation failed:', error);
        // Ultimate fallback - generic resources
        resources = [
          {
            id: 'generic-1',
            category: 'doc',
            title: `Official ${skillName} Documentation`,
            url: `https://www.google.com/search?q=${encodeURIComponent(skillName + ' official documentation')}`,
            provider: 'Search',
            difficulty: 'beginner',
            estimatedMinutes: 30,
            description: `Find official documentation for ${skillName}`,
            order: 1
          },
          {
            id: 'generic-2',
            category: 'video',
            title: `${skillName} Tutorial for Beginners`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(skillName + ' tutorial beginners')}`,
            provider: 'YouTube',
            difficulty: 'beginner',
            estimatedMinutes: 45,
            description: `Video tutorials for learning ${skillName}`,
            order: 2
          },
          {
            id: 'generic-3',
            category: 'interactive',
            title: `Practice ${skillName}`,
            url: `https://www.google.com/search?q=${encodeURIComponent(skillName + ' interactive tutorial')}`,
            provider: 'Search',
            difficulty: 'beginner',
            estimatedMinutes: 60,
            description: `Interactive exercises for ${skillName}`,
            order: 3
          }
        ];
        isAIGenerated = true;
      }
    }
    
    // Get user's learning progress for this skill
    let progress = await LearningProgress.findOne({ userId, skillName });
    
    if (!progress) {
      // Create new progress record
      progress = await LearningProgress.create({
        userId,
        skillName,
        completedResources: [],
        totalTimeSpent: 0,
        practiceUnlocked: false
      });
    }
    
    // Get current skill data
    const skill = await Skill.findOne({ userId, name: skillName });
    
    // Calculate stats
    const totalResources = resources.length;
    const completedCount = progress.completedResources.length;
    const totalEstimatedTime = resources.reduce((sum, r) => sum + r.estimatedMinutes, 0);
    const recommendedMinResources = Math.min(3, totalResources);
    
    res.json({
      skillName,
      resources,
      isAIGenerated,
      progress: {
        completedResources: progress.completedResources.map(r => r.resourceId),
        totalTimeSpent: progress.totalTimeSpent,
        practiceUnlocked: progress.practiceUnlocked,
        learningPhaseComplete: progress.learningPhaseComplete,
        lastLearningDate: progress.lastLearningDate,
        resourceData: progress.resourceData || {}
      },
      skill: skill ? {
        mastery: skill.mastery,
        confidence: skill.confidence,
        status: skill.status
      } : null,
      stats: {
        totalResources,
        completedCount,
        totalEstimatedTime,
        remainingResources: totalResources - completedCount,
        recommendedMinResources,
        progressPercent: Math.round((completedCount / totalResources) * 100)
      }
    });
  } catch (error) {
    console.error('Error getting learning guide:', error);
    res.status(500).json({ message: 'Error getting learning guide', error: error.message });
  }
});
// Update resource data (notes, ratings)
router.post('/resource-data', authenticate, async (req, res) => {
  try {
    const { skillName, resourceId, notes, isHelpful } = req.body;
    const userId = req.user.userId;

    let progress = await LearningProgress.findOne({ userId, skillName });
    if (!progress) {
      // Create if doesn't exist (edge case)
      progress = await LearningProgress.create({
        userId,
        skillName,
        completedResources: [],
        resourceData: {}
      });
    }

    if (!progress.resourceData) {
      progress.resourceData = new Map();
    }

    // Get current data or generic object (Mongoose Map handling)
    let currentData = progress.resourceData.get(resourceId);
    if (!currentData) {
      currentData = { notes: '', isHelpful: undefined, rating: undefined };
    } else {
      currentData = JSON.parse(JSON.stringify(currentData)); // Detach from mongoose
    }
    
    if (notes !== undefined) currentData.notes = notes;
    if (isHelpful !== undefined) currentData.isHelpful = isHelpful;
    currentData.lastUpdated = new Date();

    progress.resourceData.set(resourceId, currentData);
    await progress.save();

    res.json({ success: true, resourceData: progress.resourceData });
  } catch (error) {
    console.error('Error updating resource data:', error);
    res.status(500).json({ message: 'Error updating resource data', error: error.message });
  }
});
// Mark a resource as completed
router.post('/complete-resource', authenticate, async (req, res) => {
  try {
    const { skillName, resourceId, title, estimatedMinutes } = req.body;
    const userId = req.user.userId;
    
    let progress = await LearningProgress.findOne({ userId, skillName });
    
    if (!progress) {
      progress = new LearningProgress({
        userId,
        skillName,
        completedResources: []
      });
    }
    
    // Check if already completed
    const alreadyCompleted = progress.completedResources.some(r => r.resourceId === resourceId);
    
    if (!alreadyCompleted) {
      progress.completedResources.push({
        resourceId,
        title: title || resourceId,
        estimatedMinutes: estimatedMinutes || 0,
        completedAt: new Date()
      });
      
      await progress.save();
    }
    
    res.json({
      success: true,
      progress: {
        completedResources: progress.completedResources.map(r => r.resourceId),
        totalTimeSpent: progress.totalTimeSpent,
        practiceUnlocked: progress.practiceUnlocked,
        completedCount: progress.completedResources.length
      }
    });
  } catch (error) {
    console.error('Error completing resource:', error);
    res.status(500).json({ message: 'Error completing resource', error: error.message });
  }
});

// Uncomplete a resource
router.post('/uncomplete-resource', authenticate, async (req, res) => {
  try {
    const { skillName, resourceId } = req.body;
    const userId = req.user.userId;
    
    const progress = await LearningProgress.findOne({ userId, skillName });
    
    if (progress) {
      progress.completedResources = progress.completedResources.filter(
        r => r.resourceId !== resourceId
      );
      await progress.save();
    }
    
    res.json({
      success: true,
      progress: progress ? {
        completedResources: progress.completedResources.map(r => r.resourceId),
        totalTimeSpent: progress.totalTimeSpent,
        practiceUnlocked: progress.practiceUnlocked
      } : null
    });
  } catch (error) {
    console.error('Error uncompleting resource:', error);
    res.status(500).json({ message: 'Error uncompleting resource', error: error.message });
  }
});

// Mark learning phase as complete and unlock practice
router.post('/unlock-practice', authenticate, async (req, res) => {
  try {
    const { skillName } = req.body;
    const userId = req.user.userId;
    
    let progress = await LearningProgress.findOne({ userId, skillName });
    
    if (!progress) {
      progress = new LearningProgress({
        userId,
        skillName,
        completedResources: []
      });
    }
    
    progress.practiceUnlocked = true;
    progress.learningPhaseComplete = true;
    await progress.save();
    
    res.json({
      success: true,
      practiceUnlocked: true,
      message: `Practice unlocked for ${skillName}! You're ready to test your knowledge.`
    });
  } catch (error) {
    console.error('Error unlocking practice:', error);
    res.status(500).json({ message: 'Error unlocking practice', error: error.message });
  }
});

// Check if practice is available for a skill
router.get('/practice-status/:skillName', authenticate, async (req, res) => {
  try {
    const { skillName } = req.params;
    const userId = req.user.userId;
    
    const progress = await LearningProgress.findOne({ userId, skillName });
    
    res.json({
      skillName,
      practiceUnlocked: progress?.practiceUnlocked || false,
      learningStarted: !!progress,
      completedResources: progress?.completedResources.length || 0,
      totalTimeSpent: progress?.totalTimeSpent || 0
    });
  } catch (error) {
    console.error('Error checking practice status:', error);
    res.status(500).json({ message: 'Error checking practice status', error: error.message });
  }
});

// Get all supported skills with pre-built resources
router.get('/supported/skills', authenticate, async (req, res) => {
  try {
    const skills = getSupportedSkills();
    res.json({ skills, count: skills.length });
  } catch (error) {
    res.status(500).json({ message: 'Error getting supported skills', error: error.message });
  }
});

// Get user's learning progress across all skills
router.get('/progress/all', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    const allProgress = await LearningProgress.find({ userId });
    
    res.json({
      totalSkillsLearning: allProgress.length,
      skills: allProgress.map(p => ({
        skillName: p.skillName,
        completedResources: p.completedResources.length,
        totalTimeSpent: p.totalTimeSpent,
        practiceUnlocked: p.practiceUnlocked,
        lastLearningDate: p.lastLearningDate
      }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Error getting all progress', error: error.message });
  }
});

export default router;
