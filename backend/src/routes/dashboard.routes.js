import express from 'express';
import { authenticate } from '../middleware/auth.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import geminiService from '../services/gemini.service.js';

const router = express.Router();

// Generate today's daily plan based on learning tracks
router.get('/daily-plan', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if onboarding is completed
    if (!user.onboarding?.completed) {
      return res.status(400).json({ message: 'Complete onboarding first to generate daily plan' });
    }

    const { goalTrack, personalTrack } = user.learningTracks || {};
    
    if (!goalTrack?.skills?.length && !personalTrack?.skills?.length) {
      return res.status(400).json({ message: 'No learning tracks configured' });
    }

    // Get full skill details - filter by skill names since learningTracks store names not IDs
    const allSkillNames = [
      ...(goalTrack?.skills || []),
      ...(personalTrack?.skills || [])
    ];
    
    const skills = await Skill.find({ 
      name: { $in: allSkillNames },
      userId: req.user.userId 
    });

    // Calculate available time today
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const isAvailableToday = user.onboarding?.availableDays?.includes(today);
    
    if (!isAvailableToday) {
      return res.json({
        availableToday: false,
        message: `You've marked ${today} as unavailable for learning. Enjoy your day off!`,
        tasks: []
      });
    }

    const totalHoursAvailable = user.onboarding?.hoursPerDay || 2;
    const goalHours = goalTrack?.hoursPerDay || Math.floor(totalHoursAvailable * 0.7);
    const personalHours = personalTrack?.hoursPerDay || Math.ceil(totalHoursAvailable * 0.3);

    // Separate skills by track - match by skill name
    const goalSkills = skills.filter(s => goalTrack?.skills?.includes(s.name));
    const personalSkills = skills.filter(s => personalTrack?.skills?.includes(s.name));

    // Generate AI-powered tasks using Gemini
    const dailyPlan = await geminiService.generateDailyPlan({
      user,
      goalSkills,
      personalSkills,
      goalHours,
      personalHours,
      targetRole: user.onboarding?.targetRole,
      learningStyle: user.onboarding?.learningStyle,
      focusArea: user.onboarding?.focusArea
    });

    res.json({
      availableToday: true,
      totalHours: totalHoursAvailable,
      goalHours,
      personalHours,
      tasks: dailyPlan.tasks,
      focusTip: dailyPlan.focusTip,
      generatedAt: new Date()
    });

  } catch (error) {
    console.error('Error generating daily plan:', error);
    res.status(500).json({ message: 'Error generating daily plan', error: error.message });
  }
});

// Get weekly progress statistics
router.get('/weekly-progress', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get activities from last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const activities = await Activity.find({
      userId: req.user.userId,
      createdAt: { $gte: sevenDaysAgo }
    }).sort({ createdAt: 1 });

    // Group by day
    const dailyStats = {};
    const last7Days = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      last7Days.push(dateKey);
      dailyStats[dateKey] = {
        date: dateKey,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        goalTrackHours: 0,
        personalTrackHours: 0,
        totalHours: 0,
        sessionsCompleted: 0
      };
    }

    // Populate stats from activities
    // Learning tracks store skill NAMES, not IDs - need to match by name
    const goalSkillNames = (user.learningTracks?.goalTrack?.skills || []).map(s => s.toLowerCase());
    
    // Get skill name to ID mapping
    const allUserSkills = await Skill.find({ userId: req.user.userId });
    const skillIdToName = {};
    allUserSkills.forEach(skill => {
      skillIdToName[skill._id.toString()] = skill.name.toLowerCase();
    });
    
    activities.forEach(activity => {
      const dateKey = activity.createdAt.toISOString().split('T')[0];
      if (dailyStats[dateKey]) {
        const hours = activity.duration ? activity.duration / 60 : 0.5; // Default 30 min
        const skillName = skillIdToName[activity.skillId?.toString()] || '';
        const isGoalTrack = goalSkillNames.includes(skillName);
        
        if (isGoalTrack) {
          dailyStats[dateKey].goalTrackHours += hours;
        } else {
          dailyStats[dateKey].personalTrackHours += hours;
        }
        dailyStats[dateKey].totalHours += hours;
        dailyStats[dateKey].sessionsCompleted += 1;
      }
    });

    const weeklyData = last7Days.map(date => dailyStats[date]);
    
    // Calculate totals
    const totalGoalHours = weeklyData.reduce((sum, day) => sum + day.goalTrackHours, 0);
    const totalPersonalHours = weeklyData.reduce((sum, day) => sum + day.personalTrackHours, 0);
    const totalSessions = weeklyData.reduce((sum, day) => sum + day.sessionsCompleted, 0);

    // Calculate weekly targets (7 days * daily hours)
    const dailyGoalHours = user.learningTracks?.goalTrack?.hoursPerDay || 0;
    const dailyPersonalHours = user.learningTracks?.personalTrack?.hoursPerDay || 0;
    const weeklyGoalTarget = dailyGoalHours * 7;
    const weeklyPersonalTarget = dailyPersonalHours * 7;

    // Calculate completion percentages
    const goalCompletion = weeklyGoalTarget > 0 ? Math.round((totalGoalHours / weeklyGoalTarget) * 100) : 0;
    const personalCompletion = weeklyPersonalTarget > 0 ? Math.round((totalPersonalHours / weeklyPersonalTarget) * 100) : 0;

    res.json({
      weeklyData,
      totals: {
        goalTrackHours: Math.round(totalGoalHours * 10) / 10,
        personalTrackHours: Math.round(totalPersonalHours * 10) / 10,
        totalHours: Math.round((totalGoalHours + totalPersonalHours) * 10) / 10,
        sessionsCompleted: totalSessions
      },
      targets: {
        weeklyGoalTarget: Math.round(weeklyGoalTarget * 10) / 10,
        weeklyPersonalTarget: Math.round(weeklyPersonalTarget * 10) / 10,
        goalCompletion,
        personalCompletion
      }
    });

  } catch (error) {
    console.error('Error fetching weekly progress:', error);
    res.status(500).json({ message: 'Error fetching weekly progress', error: error.message });
  }
});

// Get skills with decay warnings (not practiced in 14+ days)
router.get('/skill-decay', authenticate, async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.user.userId });
    
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const decayedSkills = skills.filter(skill => {
      const lastPracticed = skill.lastPracticedAt || skill.createdAt;
      return lastPracticed < fourteenDaysAgo;
    }).map(skill => {
      const lastPracticed = skill.lastPracticedAt || skill.createdAt;
      const daysSince = Math.floor((new Date() - lastPracticed) / (1000 * 60 * 60 * 24));
      
      return {
        _id: skill._id,
        name: skill.name,
        mastery: skill.mastery,
        category: skill.category,
        daysSincePractice: daysSince,
        lastPracticed: lastPracticed,
        severity: daysSince > 30 ? 'high' : daysSince > 21 ? 'medium' : 'low'
      };
    }).sort((a, b) => b.daysSincePractice - a.daysSincePractice);

    res.json({
      count: decayedSkills.length,
      skills: decayedSkills
    });

  } catch (error) {
    console.error('Error checking skill decay:', error);
    res.status(500).json({ message: 'Error checking skill decay', error: error.message });
  }
});

// Get interview readiness countdown
router.get('/interview-countdown', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.onboarding?.targetTimeline) {
      return res.json({
        hasTarget: false,
        message: 'No target timeline set'
      });
    }

    const targetDate = new Date(user.onboarding.targetTimeline);
    const today = new Date();
    const daysRemaining = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24));
    
    // Get skills for readiness calculation
    const skills = await Skill.find({ userId: req.user.userId });
    const totalSkills = skills.length;
    const strongSkills = skills.filter(s => s.mastery >= 70).length;
    const readinessPercentage = totalSkills > 0 ? Math.round((strongSkills / totalSkills) * 100) : 0;

    // Determine readiness status
    let status = 'on-track';
    let message = 'You\'re making good progress!';
    
    if (daysRemaining < 0) {
      status = 'overdue';
      message = 'Your target date has passed. Consider setting a new goal.';
    } else if (readinessPercentage >= 80) {
      status = 'ready';
      message = 'You\'re interview ready! Time to start applying.';
    } else if (daysRemaining < 30 && readinessPercentage < 60) {
      status = 'at-risk';
      message = 'You need to accelerate your preparation.';
    }

    res.json({
      hasTarget: true,
      targetDate: user.onboarding.targetTimeline,
      targetRole: user.onboarding.targetRole,
      daysRemaining,
      readinessPercentage,
      status,
      message,
      stats: {
        totalSkills,
        strongSkills,
        developingSkills: skills.filter(s => s.mastery >= 40 && s.mastery < 70).length,
        weakSkills: skills.filter(s => s.mastery < 40).length
      }
    });

  } catch (error) {
    console.error('Error calculating interview countdown:', error);
    res.status(500).json({ message: 'Error calculating interview countdown', error: error.message });
  }
});

export default router;
