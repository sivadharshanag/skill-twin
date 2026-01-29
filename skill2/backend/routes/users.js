/**
 * SkillForge AI - User Routes
 * User profile, preferences, and progress management
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Role = require('../models/Role');
const TimeTrackingSession = require('../models/TimeTrackingSession');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');
const { preferencesValidation } = require('../middleware/validation');

/**
 * @route   GET /api/users/profile
 * @desc    Get user profile with full details
 * @access  Private
 */
router.get('/profile', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('preferences.targetRole')
    .populate({
      path: 'enrolledRoadmaps.roadmap',
      populate: { path: 'role' }
    })
    .populate('languageLearning.language');

  if (!user) {
    throw new ApiError('User not found', 404);
  }

  // Calculate additional stats
  const todayStudyTime = user.getTodayStudyTime();
  const activeRoadmaps = user.enrolledRoadmaps.filter(r =>
    r.status === 'current' || r.status === 'active'
  );

  res.status(200).json({
    success: true,
    data: {
      user,
      stats: {
        todayStudyTime,
        activeRoadmapCount: activeRoadmaps.length,
        canEnrollNewRoadmap: user.canEnrollNewRoadmap()
      }
    }
  });
}));

/**
 * @route   PUT /api/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const { name, avatar } = req.body;

  const updateData = {};
  if (name) updateData.name = name;
  if (avatar !== undefined) updateData.avatar = avatar;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { ...updateData, isOnboarded: true } },
    { new: true, runValidators: true }
  ).populate('preferences.targetRole');

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: user
  });
}));

/**
 * @route   PUT /api/users/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', protect, preferencesValidation, asyncHandler(async (req, res) => {
  const { targetRole, skillLevel, dailyStudyTime, preferredLanguage } = req.body;

  // Validate target role if provided
  if (targetRole) {
    const roleExists = await Role.isValidRole(targetRole);
    if (!roleExists) {
      throw new ApiError('Invalid target role selected', 400);
    }
  }

  const updateData = { preferences: {} };
  if (targetRole) updateData.preferences.targetRole = targetRole;
  if (skillLevel) updateData.preferences.skillLevel = skillLevel;
  if (dailyStudyTime) updateData.preferences.dailyStudyTime = dailyStudyTime;
  if (preferredLanguage) updateData.preferences.preferredLanguage = preferredLanguage;


  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('preferences.targetRole');

  res.status(200).json({
    success: true,
    message: 'Preferences updated successfully',
    data: {
      preferences: user.preferences
    }
  });
}));

/**
 * @route   GET /api/users/outcomes
 * @desc    Get job outcomes for current user
 * @access  Private
 */
router.get('/outcomes', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('jobOutcomes');
  res.status(200).json({
    success: true,
    data: user?.jobOutcomes || []
  });
}));

/**
 * @route   POST /api/users/outcomes
 * @desc    Add job outcome entry
 * @access  Private
 */
router.post('/outcomes', protect, asyncHandler(async (req, res) => {
  const { status, company, role, source, salary, location, notes, date } = req.body;

  const user = await User.findById(req.user.id);
  user.jobOutcomes.push({
    status,
    company,
    role,
    source,
    salary,
    location,
    notes,
    date: date ? new Date(date) : new Date()
  });
  await user.save();

  res.status(201).json({
    success: true,
    data: user.jobOutcomes
  });
}));

/**
 * @route   GET /api/users/study-time
 * @desc    Get study time data for heatmap
 * @access  Private
 */
router.get('/study-time', protect, asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const user = await User.findById(req.user.id);

  let studyTimeData = user.studyTime;

  // Filter by date range if provided
  if (startDate || endDate) {
    studyTimeData = studyTimeData.filter(st => {
      const date = new Date(st.date);
      if (startDate && date < new Date(startDate)) return false;
      if (endDate && date > new Date(endDate)) return false;
      return true;
    });
  }

  // Format for heatmap
  const heatmapData = studyTimeData.map(st => ({
    date: st.date,
    minutes: st.minutes,
    topicsCompleted: st.topicsCompleted,
    level: getActivityLevel(st.minutes)
  }));

  res.status(200).json({
    success: true,
    data: heatmapData
  });
}));

/**
 * @route   GET /api/users/study-time/today
 * @desc    Get today's study time
 * @access  Private
 */
router.get('/study-time/today', protect, asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sessions = await TimeTrackingSession.getSessionsForDate(req.user.id, today);
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);

  res.status(200).json({
    success: true,
    data: {
      date: today,
      totalMinutes,
      sessions: sessions.length
    }
  });
}));

/**
 * @route   GET /api/users/analytics
 * @desc    Get user analytics for dashboard
 * @access  Private
 */
router.get('/analytics', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('enrolledRoadmaps.roadmap');

  // Weekly study time
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const weeklyStudyTime = user.studyTime
    .filter(st => new Date(st.date) >= weekAgo)
    .map(st => ({
      date: st.date,
      minutes: st.minutes,
      topicsCompleted: st.topicsCompleted
    }));

  // Roadmap progress
  const roadmapProgress = user.enrolledRoadmaps.map(er => ({
    roadmap: er.roadmap,
    status: er.status,
    progress: er.progress,
    completedTopicsCount: er.completedTopics.length
  }));

  // Calculate streaks
  const currentStreak = calculateStreak(user.studyTime);

  res.status(200).json({
    success: true,
    data: {
      weeklyStudyTime,
      roadmapProgress,
      currentStreak,
      totalTopicsCompleted: user.enrolledRoadmaps.reduce(
        (sum, er) => sum + er.completedTopics.length, 0
      ),
      totalStudyHours: Math.round(
        user.studyTime.reduce((sum, st) => sum + st.minutes, 0) / 60
      )
    }
  });
}));

/**
 * @route   PUT /api/users/career-data
 * @desc    Update career data (LeetCode/GitHub usernames)
 * @access  Private
 */
router.get('/career-data', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw new ApiError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user.careerData
  });
}));

/**
 * @route   PUT /api/users/career-data
 * @desc    Update career data (LeetCode/GitHub usernames)
 * @access  Private
 */
router.put('/career-data', protect, asyncHandler(async (req, res) => {
  const { leetcodeUsername, githubUsername } = req.body;

  const updateData = {};
  if (leetcodeUsername !== undefined) {
    updateData['careerData.leetcodeUsername'] = leetcodeUsername;
  }
  if (githubUsername !== undefined) {
    updateData['careerData.githubUsername'] = githubUsername;
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateData },
    { new: true }
  );

  res.status(200).json({
    success: true,
    message: 'Career data updated',
    data: user.careerData
  });
}));

// Helper function to determine activity level for heatmap
function getActivityLevel(minutes) {
  if (minutes === 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

// Helper function to calculate study streak
function calculateStreak(studyTime) {
  if (!studyTime || studyTime.length === 0) return 0;

  // Sort by date descending
  const sorted = [...studyTime]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter(st => st.minutes > 0);

  if (sorted.length === 0) return 0;

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  for (const st of sorted) {
    const stDate = new Date(st.date);
    stDate.setHours(0, 0, 0, 0);

    const diffDays = Math.floor((currentDate - stDate) / (1000 * 60 * 60 * 24));

    if (diffDays <= 1) {
      streak++;
      currentDate = stDate;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * @route   PUT /api/users/career-data
 * @desc    Update career data (LeetCode, GitHub usernames)
 * @access  Private
 */
router.put('/career-data', protect, asyncHandler(async (req, res) => {
  const { leetcodeUsername, githubUsername } = req.body;

  const updateData = { careerData: {} };
  if (leetcodeUsername !== undefined) updateData.careerData.leetcodeUsername = leetcodeUsername;
  if (githubUsername !== undefined) updateData.careerData.githubUsername = githubUsername;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('preferences.targetRole');

  res.status(200).json({
    success: true,
    message: 'Career data updated successfully',
    data: user
  });
}));

/**
 * @route   GET /api/users/career-data
 * @desc    Get user career data
 * @access  Private
 */
router.get('/career-data', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('careerData');

  if (!user) {
    throw new ApiError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user.careerData || {}
  });
}));

/**
 * @route   POST /api/users/verify-leetcode
 * @desc    Verify LeetCode username
 * @access  Private
 */
router.post('/verify-leetcode', protect, asyncHandler(async (req, res) => {
  const { username } = req.body;

  if (!username) {
    throw new ApiError('Username is required', 400);
  }

  const axios = require('axios');

  const query = `query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile { ranking }
      submitStatsGlobal {
        acSubmissionNum { difficulty count }
      }
    }
  }`;

  try {
    const response = await axios.post(
      'https://leetcode.com/graphql',
      { query, variables: { username } },
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0',
        },
        timeout: 10000
      }
    );

    if (response.data?.data?.matchedUser) {
      const totalSolved = response.data.data.matchedUser.submitStatsGlobal?.acSubmissionNum?.find(
        item => item.difficulty === 'All'
      )?.count || 0;

      res.status(200).json({
        success: true,
        data: {
          valid: true,
          username: response.data.data.matchedUser.username,
          totalSolved
        }
      });
    } else {
      res.status(404).json({
        success: false,
        data: { valid: false }
      });
    }
  } catch (error) {
    console.error('LeetCode verification error:', error.message);
    throw new ApiError('Failed to verify LeetCode username', 500);
  }
}));

/**
 * @route   POST /api/users/verify-github
 * @desc    Verify GitHub username
 * @access  Private
 */
router.post('/verify-github', protect, asyncHandler(async (req, res) => {
  const { username } = req.body;

  if (!username) {
    throw new ApiError('Username is required', 400);
  }

  const axios = require('axios');

  try {
    const response = await axios.get(`https://api.github.com/users/${username}`, {
      headers: {
        'User-Agent': 'SkillForge-AI',
        Accept: 'application/vnd.github+json'
      },
      timeout: 10000
    });

    if (response.data && response.data.login) {
      res.status(200).json({
        success: true,
        data: {
          valid: true,
          username: response.data.login,
          publicRepos: response.data.public_repos || 0,
          followers: response.data.followers || 0
        }
      });
    } else {
      res.status(404).json({
        success: false,
        data: { valid: false }
      });
    }
  } catch (error) {
    if (error.response?.status === 404) {
      res.status(404).json({
        success: false,
        data: { valid: false }
      });
    } else {
      console.error('GitHub verification error:', error.message);
      throw new ApiError('Failed to verify GitHub username', 500);
    }
  }
}));

/**
 * @route   GET /api/users/export
 * @desc    Export user data (privacy compliance)
 * @access  Private
 */
router.get('/export', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('-password')
    .populate('preferences.targetRole')
    .populate('enrolledRoadmaps.roadmap', 'title');

  if (!user) {
    throw new ApiError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user
  });
}));

module.exports = router;
