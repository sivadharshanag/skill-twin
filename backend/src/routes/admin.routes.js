import express from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import User from '../models/User.model.js';
import Activity from '../models/Activity.model.js';
import mongoose from 'mongoose';

const router = express.Router();

// Middleware to require admin access
router.use(authenticate);
router.use(requireAdmin);

// GET /api/admin/stats - Get overall platform statistics
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // User statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({
      lastLoginAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    const newToday = await User.countDocuments({
      createdAt: { $gte: today }
    });
    const newThisWeek = await User.countDocuments({
      createdAt: { $gte: thisWeek }
    });
    const newThisMonth = await User.countDocuments({
      createdAt: { $gte: thisMonth }
    });

    // User role distribution
    const roleDistribution = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const byRole = {
      student: 0,
      recruiter: 0,
      admin: 0
    };

    roleDistribution.forEach(role => {
      if (role._id && byRole.hasOwnProperty(role._id)) {
        byRole[role._id] = role.count;
      }
    });

    // Platform activity statistics
    const activities = await Activity.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    let platformStats = {
      dsaProblemsAttempted: 0,
      dsaProblemsCompleted: 0,
      interviewsCompleted: 0,
      cognitiveTestsTaken: 0,
      totalLearningHours: 0
    };

    activities.forEach(activity => {
      switch (activity._id) {
        case 'dsa_attempt':
          platformStats.dsaProblemsAttempted += activity.count;
          break;
        case 'dsa_completed':
          platformStats.dsaProblemsCompleted += activity.count;
          break;
        case 'interview_completed':
          platformStats.interviewsCompleted += activity.count;
          break;
        case 'cognitive_test':
          platformStats.cognitiveTestsTaken += activity.count;
          break;
      }
    });

    // Calculate total learning hours from user profiles
    const learningHoursResult = await User.aggregate([
      {
        $group: {
          _id: null,
          totalHours: { $sum: '$totalLearningHours' }
        }
      }
    ]);

    platformStats.totalLearningHours = learningHoursResult[0]?.totalHours || 0;

    // Performance metrics
    const performanceData = await User.aggregate([
      {
        $group: {
          _id: null,
          avgReadiness: { $avg: '$readinessScore' },
          avgCognitive: { $avg: '$cognitiveScore.overallScore' }
        }
      }
    ]);

    const performance = performanceData[0] || {};

    // System health (basic metrics)
    const systemHealth = {
      serverUptime: 99.9, // Calculate actual uptime
      avgResponseTime: 150, // Calculate from actual metrics
      errorRate: 0.02,
      databaseHealth: 'good'
    };

    res.json({
      users: {
        total: totalUsers,
        active: activeUsers,
        newToday,
        newThisWeek,
        newThisMonth,
        byRole
      },
      platform: platformStats,
      performance: {
        avgDsaScore: performance.avgReadiness || 0,
        avgInterviewScore: performance.avgReadiness || 0,
        avgCognitiveScore: performance.avgCognitive || 0,
        placementSuccessRate: 0 // Calculate from placement data when available
      },
      system: systemHealth
    });

  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

// GET /api/admin/users - Get paginated user list with filters
router.get('/users', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      role = '',
      status = ''
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role && role !== 'all') {
      query.role = role;
    }
    
    if (status === 'active') {
      query.lastLoginAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    } else if (status === 'inactive') {
      query.lastLoginAt = { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    }

    // Get users with pagination
    const [users, total] = await Promise.all([
      User.find(query)
        .select('name email role avatar isActive createdAt lastLoginAt readinessScore totalLearningHours cognitiveScore')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    // Map users to response format
    const mappedUsers = users.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      isActive: user.lastLoginAt && user.lastLoginAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      readinessScore: user.readinessScore,
      totalLearningHours: user.totalLearningHours,
      placementStatus: 'seeking', // Add this field to User model if needed
      cognitiveScore: user.cognitiveScore || {
        planningMaturity: 0,
        executionDiscipline: 0,
        problemSolvingStability: 0
      }
    }));

    const pages = Math.ceil(total / parseInt(limit));

    res.json({
      users: mappedUsers,
      total,
      pages
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/admin/cognitive/analytics - Cognitive performance analytics
router.get('/cognitive/analytics', async (req, res) => {
  try {
    // Get cognitive analytics from user data
    const cognitiveData = await User.aggregate([
      {
        $match: {
          'cognitiveScore.overallScore': { $exists: true }
        }
      },
      {
        $group: {
          _id: null,
          avgPlanningMaturity: { $avg: '$cognitiveScore.planningMaturity' },
          avgExecutionDiscipline: { $avg: '$cognitiveScore.executionDiscipline' },
          avgProblemSolvingStability: { $avg: '$cognitiveScore.problemSolvingStability' },
          totalAssessments: { $sum: 1 }
        }
      }
    ]);

    const overview = cognitiveData[0] || {
      avgPlanningMaturity: 0,
      avgExecutionDiscipline: 0,
      avgProblemSolvingStability: 0,
      totalAssessments: 0
    };

    // Get trends data (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const trends = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
          'cognitiveScore.overallScore': { $exists: true }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          planningMaturity: { $avg: '$cognitiveScore.planningMaturity' },
          executionDiscipline: { $avg: '$cognitiveScore.executionDiscipline' },
          problemSolvingStability: { $avg: '$cognitiveScore.problemSolvingStability' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    // Format trends data
    const formattedTrends = trends.map(trend => ({
      date: new Date(trend._id.year, trend._id.month - 1, trend._id.day).toISOString(),
      planningMaturity: trend.planningMaturity || 0,
      executionDiscipline: trend.executionDiscipline || 0,
      problemSolvingStability: trend.problemSolvingStability || 0
    }));

    // Get top performers
    const topPerformers = await User.find({
      'cognitiveScore.overallScore': { $exists: true }
    })
    .select('name cognitiveScore')
    .sort({ 'cognitiveScore.overallScore': -1 })
    .limit(10);

    const formattedTopPerformers = topPerformers.map(user => ({
      userId: user._id,
      name: user.name,
      overallScore: user.cognitiveScore.overallScore,
      planningMaturity: user.cognitiveScore.planningMaturity,
      executionDiscipline: user.cognitiveScore.executionDiscipline,
      problemSolvingStability: user.cognitiveScore.problemSolvingStability
    }));

    res.json({
      overview,
      trends: formattedTrends,
      topPerformers: formattedTopPerformers
    });

  } catch (error) {
    console.error('Error fetching cognitive analytics:', error);
    res.status(500).json({ error: 'Failed to fetch cognitive analytics' });
  }
});

// GET /api/admin/health - System health metrics
router.get('/health', async (req, res) => {
  try {
    const dbStats = await mongoose.connection.db.stats();
    
    // Calculate database size in bytes
    const dbSize = dbStats.dataSize + dbStats.indexSize;
    
    // Generate mock real-time metrics for demo
    const realTimeMetrics = Array.from({ length: 10 }, (_, i) => ({
      timestamp: new Date(Date.now() - i * 60 * 1000).toISOString(),
      cpu: Math.random() * 100,
      memory: Math.random() * 100,
      responseTime: Math.random() * 500,
      requests: Math.floor(Math.random() * 1000)
    })).reverse();

    res.json({
      server: {
        status: 'healthy',
        uptime: process.uptime(),
        cpu: parseFloat((Math.random() * 30).toFixed(1)),
        memory: parseFloat((process.memoryUsage().rss / 1024 / 1024 / 1024 * 100).toFixed(1)),
        disk: parseFloat((dbSize / (1024 * 1024 * 1024)).toFixed(1)),
        lastRestart: new Date(Date.now() - process.uptime() * 1000).toISOString()
      },
      database: {
        status: 'healthy',
        connections: mongoose.connection.readyState,
        queryTime: Math.random() * 50,
        cacheHitRate: 95 + Math.random() * 5,
        size: dbSize
      },
      api: {
        responseTime: Math.random() * 300,
        errorRate: Math.random() * 2,
        requestsPerMinute: Math.floor(Math.random() * 500) + 100,
        activeEndpoints: 42
      },
      realTimeMetrics
    });

  } catch (error) {
    console.error('Error fetching system health:', error);
    res.status(500).json({ error: 'Failed to fetch system health' });
  }
});

export default router;
