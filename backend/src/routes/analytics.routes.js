import express from 'express';
import { authenticate } from '../middleware/auth.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';

const router = express.Router();

// GET /api/analytics/overview - Comprehensive dashboard analytics
router.get('/overview', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Fetch all required data in parallel
    const [user, skills, activities] = await Promise.all([
      User.findById(userId),
      Skill.find({ userId }),
      Activity.find({ userId }).sort({ createdAt: -1 }).limit(100)
    ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Calculate skill metrics
    const totalSkills = skills.length;
    const strongSkills = skills.filter(s => s.mastery >= 70).length;
    const developingSkills = skills.filter(s => s.mastery >= 40 && s.mastery < 70).length;
    const weakSkills = skills.filter(s => s.mastery < 40).length;

    // Calculate readiness score
    let readinessScore = 0;
    if (skills.length > 0) {
      const totalScore = skills.reduce((sum, skill) => {
        return sum + (skill.mastery * 0.4 + skill.stability * 0.3 + skill.confidence * 0.2 + skill.retention * 0.1);
      }, 0);
      readinessScore = Math.round(totalScore / skills.length);
    }

    // Calculate learning hours from activities
    const totalLearningHours = activities.reduce((total, activity) => {
      return total + ((activity.duration || 30) / 60);
    }, 0);

    // Get skill breakdown by category/technology
    const skillBreakdown = skills.reduce((acc, skill) => {
      const category = skill.category || 'Other';
      if (!acc[category]) {
        acc[category] = {
          category,
          count: 0,
          averageMastery: 0,
          skills: []
        };
      }
      acc[category].count++;
      acc[category].skills.push({
        name: skill.name,
        mastery: skill.mastery,
        status: skill.status
      });
      return acc;
    }, {});

    // Calculate average mastery per category
    Object.values(skillBreakdown).forEach(category => {
      category.averageMastery = Math.round(
        category.skills.reduce((sum, s) => sum + s.mastery, 0) / category.skills.length
      );
    });

    // Get recent practice pattern (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentActivities = activities.filter(a => new Date(a.createdAt) >= sevenDaysAgo);
    const practiceStreak = calculatePracticeStreak(activities);

    // Learning velocity (skills improved in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentImprovements = skills.filter(skill => {
      const practiceHistory = skill.practiceHistory || [];
      return practiceHistory.some(p => new Date(p.date) >= thirtyDaysAgo && p.performance !== 'poor');
    }).length;

    // Time distribution
    const timeDistribution = {
      totalMinutes: Math.round(totalLearningHours * 60),
      coding: 0,
      learning: 0,
      quizzes: 0,
      other: 0
    };

    activities.forEach(activity => {
      const duration = activity.duration || 30;
      switch (activity.type) {
        case 'Practice Session':
        case 'Coding Practice':
          timeDistribution.coding += duration;
          break;
        case 'Learning':
        case 'Course Progress':
          timeDistribution.learning += duration;
          break;
        case 'Quiz':
        case 'Assessment':
          timeDistribution.quizzes += duration;
          break;
        default:
          timeDistribution.other += duration;
      }
    });

    // Response structure - all fields guaranteed, no undefined
    res.json({
      // Core metrics
      readinessScore: readinessScore || 0,
      riskLevel: user.riskLevel || calculateRiskLevel(readinessScore),
      totalLearningHours: Math.round(totalLearningHours * 10) / 10,
      
      // Skill stats
      skillStats: {
        total: totalSkills,
        strong: strongSkills,
        developing: developingSkills,
        weak: weakSkills
      },

      // Skill breakdown by category
      skillBreakdown: Object.values(skillBreakdown),

      // Practice patterns
      practiceStats: {
        currentStreak: practiceStreak,
        totalSessions: activities.length,
        recentSessions: recentActivities.length, // Last 7 days
        averageSessionDuration: activities.length > 0 
          ? Math.round(activities.reduce((sum, a) => sum + (a.duration || 30), 0) / activities.length)
          : 0
      },

      // Time distribution
      timeDistribution,

      // Learning velocity
      learningVelocity: {
        skillsImprovedLast30Days: recentImprovements,
        averageMasteryGain: recentImprovements > 0 
          ? Math.round((recentImprovements / totalSkills) * 100) 
          : 0
      },

      // Top performing skills
      topSkills: skills
        .sort((a, b) => b.mastery - a.mastery)
        .slice(0, 5)
        .map(s => ({
          name: s.name,
          mastery: s.mastery,
          category: s.category,
          status: s.status
        })),

      // Skills needing attention
      skillsNeedingAttention: skills
        .filter(s => s.mastery < 50)
        .sort((a, b) => a.mastery - b.mastery)
        .slice(0, 5)
        .map(s => ({
          name: s.name,
          mastery: s.mastery,
          category: s.category,
          status: s.status,
          daysSinceLastPractice: calculateDaysSince(s.lastPracticedAt || s.createdAt)
        })),

      // Generated timestamp
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating analytics overview:', error);
    res.status(500).json({ 
      message: 'Error generating analytics',
      error: error.message 
    });
  }
});

// GET /api/analytics/skill-breakdown - Detailed skill analytics
router.get('/skill-breakdown', authenticate, async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.user.userId });

    if (skills.length === 0) {
      return res.json({
        categories: [],
        technologies: [],
        statusDistribution: { strong: 0, developing: 0, weak: 0 }
      });
    }

    // Group by category and technology
    const byCategory = {};
    const byTechnology = {};

    skills.forEach(skill => {
      const category = skill.category || 'Other';
      const technology = skill.name;

      // By category
      if (!byCategory[category]) {
        byCategory[category] = {
          name: category,
          count: 0,
          avgMastery: 0,
          skills: []
        };
      }
      byCategory[category].count++;
      byCategory[category].skills.push(skill.mastery);

      // By technology
      if (!byTechnology[technology]) {
        byTechnology[technology] = {
          name: technology,
          mastery: skill.mastery,
          stability: skill.stability,
          confidence: skill.confidence,
          retention: skill.retention,
          status: skill.status,
          practiceCount: (skill.practiceHistory || []).length
        };
      }
    });

    // Calculate averages
    Object.values(byCategory).forEach(cat => {
      cat.avgMastery = Math.round(
        cat.skills.reduce((sum, m) => sum + m, 0) / cat.skills.length
      );
      delete cat.skills; // Remove raw data
    });

    res.json({
      categories: Object.values(byCategory),
      technologies: Object.values(byTechnology),
      statusDistribution: {
        strong: skills.filter(s => s.status === 'strong').length,
        developing: skills.filter(s => s.status === 'developing').length,
        weak: skills.filter(s => s.status === 'weak').length
      }
    });

  } catch (error) {
    console.error('Error getting skill breakdown:', error);
    res.status(500).json({ message: 'Error getting skill breakdown' });
  }
});

// Helper functions
function calculatePracticeStreak(activities) {
  if (activities.length === 0) return 0;

  const sortedDates = activities
    .map(a => {
      const date = new Date(a.createdAt);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    })
    .filter((value, index, self) => self.indexOf(value) === index) // Unique dates
    .sort((a, b) => b - a); // Descending

  if (sortedDates.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let currentDate = today.getTime();

  for (const practiceDate of sortedDates) {
    const diffDays = Math.floor((currentDate - practiceDate) / (1000 * 60 * 60 * 24));
    
    if (diffDays === streak) {
      streak++;
    } else if (diffDays > streak) {
      break;
    }
  }

  return streak;
}

function calculateDaysSince(date) {
  if (!date) return null;
  const now = new Date();
  const then = new Date(date);
  return Math.floor((now - then) / (1000 * 60 * 60 * 24));
}

function calculateRiskLevel(readiness) {
  if (readiness >= 70) return 'low';
  if (readiness >= 50) return 'medium';
  return 'high';
}

export default router;
