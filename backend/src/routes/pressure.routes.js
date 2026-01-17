import express from 'express';
import PressureSession from '../models/PressureSession.model.js';
import { authenticate } from '../middleware/auth.js';
import {
  analyzeStressPatterns,
  calculatePressureScore,
  detectPanicMoments,
  calculatePerformanceMetrics,
  determineStressLevel,
  calculateStressTimeline,
  calculatePerformanceDegradation
} from '../services/pressureEmulator.service.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authenticate);

/**
 * POST /api/pressure/start
 * Start a new pressure session
 */
router.post('/start', async (req, res) => {
  try {
    const { problemId, problemTitle, difficulty, timeLimit } = req.body;
    
    if (!problemId || !problemTitle || !difficulty || !timeLimit) {
      return res.status(400).json({ 
        error: 'Missing required fields: problemId, problemTitle, difficulty, timeLimit' 
      });
    }
    
    // Create new pressure session
    const session = new PressureSession({
      userId: req.user.userId,
      problemId,
      problemTitle,
      difficulty,
      timeLimit,
      startTime: new Date(),
      completionStatus: 'in-progress'
    });
    
    await session.save();
    
    res.status(201).json({
      success: true,
      sessionId: session._id,
      timeRemaining: session.getTimeRemaining()
    });
  } catch (error) {
    console.error('Error starting pressure session:', error);
    res.status(500).json({ error: 'Failed to start pressure session' });
  }
});

/**
 * POST /api/pressure/keystroke
 * Record keystroke event
 */
router.post('/keystroke', async (req, res) => {
  try {
    const { sessionId, key, eventType, code, cursorPosition } = req.body;
    
    if (!sessionId || !key || !eventType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const session = await PressureSession.findOne({
      _id: sessionId,
      userId: req.user.userId,
      completionStatus: 'in-progress'
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Active session not found' });
    }
    
    // Check if time limit exceeded
    const timeRemaining = session.getTimeRemaining();
    if (timeRemaining <= 0) {
      session.completionStatus = 'timeout';
      session.endTime = new Date();
      session.timeSpent = session.timeLimit;
      await session.save();
      
      return res.status(400).json({ 
        error: 'Time limit exceeded',
        timeRemaining: 0
      });
    }
    
    // Add keystroke
    session.addKeystroke(key, eventType, code, cursorPosition);
    await session.save();
    
    res.json({
      success: true,
      timeRemaining: session.getTimeRemaining()
    });
  } catch (error) {
    console.error('Error recording keystroke:', error);
    res.status(500).json({ error: 'Failed to record keystroke' });
  }
});

/**
 * POST /api/pressure/pause
 * Record pause event
 */
router.post('/pause', async (req, res) => {
  try {
    const { sessionId, startTime, endTime, codeBeforePause, codeAfterPause } = req.body;
    
    if (!sessionId || !startTime) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const session = await PressureSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    session.recordPause(
      new Date(startTime),
      endTime ? new Date(endTime) : new Date(),
      codeBeforePause,
      codeAfterPause
    );
    
    await session.save();
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error recording pause:', error);
    res.status(500).json({ error: 'Failed to record pause' });
  }
});

/**
 * POST /api/pressure/submit
 * Submit solution and analyze performance
 */
router.post('/submit', async (req, res) => {
  try {
    const { sessionId, code } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' });
    }
    
    const session = await PressureSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    // Update session
    session.submittedCode = code || '';
    session.endTime = new Date();
    session.timeSpent = Math.round((session.endTime - session.startTime) / 1000);
    session.completionStatus = 'completed';
    
    // Calculate metrics
    const performanceMetrics = calculatePerformanceMetrics(session);
    const panicMoments = detectPanicMoments(session);
    const pressureScore = calculatePressureScore(session);
    const stressLevel = determineStressLevel(pressureScore);
    const stressTimeline = calculateStressTimeline(session);
    const performanceDegradation = calculatePerformanceDegradation(session);
    
    // Initialize analysis
    session.analysis = {
      pressureScore,
      stressLevel,
      stressTimeline,
      panicMoments,
      performanceMetrics,
      performanceDegradation
    };
    
    await session.save();
    
    // Run AI analysis and wait for it to complete
    try {
      const insights = await analyzeStressPatterns(session);
      session.insights = insights;
      
      // Extract recommendations from insights
      if (insights.recommendations && insights.recommendations.length > 0) {
        session.analysis.recommendations = insights.recommendations;
      }
      
      await session.save();
      
      // Return response with AI insights included
      res.json({
        success: true,
        analysis: {
          pressureScore,
          stressLevel,
          performanceDegradation,
          stressTimeline,
          performanceMetrics,
          panicMoments
        },
        insights
      });
    } catch (aiError) {
      console.error('Error in AI analysis:', aiError);
      
      // Return without insights if AI fails
      res.json({
        success: true,
        analysis: {
          pressureScore,
          stressLevel,
          performanceDegradation,
          stressTimeline,
          performanceMetrics,
          panicMoments
        },
        insights: {
          aiAnalysis: 'AI analysis temporarily unavailable. Please try again later.',
          strengthsUnderPressure: [],
          weaknessesUnderPressure: [],
          recommendations: ['Complete the coding challenge with actual keystrokes to get personalized AI feedback'],
          comparisonToNoPressure: ''
        }
      });
    }
  } catch (error) {
    console.error('Error submitting solution:', error);
    res.status(500).json({ error: 'Failed to submit solution' });
  }
});

/**
 * GET /api/pressure/session/:id
 * Get detailed session information
 */
router.get('/session/:id', async (req, res) => {
  try {
    const session = await PressureSession.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({
      sessionId: session._id,
      problemTitle: session.problemTitle,
      difficulty: session.difficulty,
      timeLimit: session.timeLimit,
      timeSpent: session.timeSpent,
      completionStatus: session.completionStatus,
      submittedCode: session.submittedCode,
      analysis: session.analysis,
      insights: session.insights,
      createdAt: session.createdAt
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

/**
 * GET /api/pressure/sessions
 * Get user's pressure sessions
 */
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await PressureSession.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('problemTitle difficulty timeLimit timeSpent completionStatus analysis.pressureScore analysis.stressLevel createdAt');
    
    res.json({ sessions });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

/**
 * GET /api/pressure/stats
 * Get user's pressure statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const sessions = await PressureSession.find({
      userId: req.user.userId,
      completionStatus: 'completed'
    });
    
    if (sessions.length === 0) {
      return res.json({
        totalSessions: 0,
        averagePressureScore: 0,
        averageStressLevel: 'low',
        completionRate: 0,
        averageTimeUsage: 0
      });
    }
    
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.completionStatus === 'completed').length;
    const avgPressureScore = sessions.reduce((sum, s) => 
      sum + (s.analysis?.pressureScore || 0), 0
    ) / totalSessions;
    
    const avgTimeUsage = sessions.reduce((sum, s) => {
      const usage = s.timeSpent && s.timeLimit ? (s.timeSpent / s.timeLimit) * 100 : 0;
      return sum + usage;
    }, 0) / totalSessions;
    
    // Determine average stress level
    const stressLevels = sessions.map(s => s.analysis?.stressLevel || 'low');
    const stressLevelCounts = stressLevels.reduce((acc, level) => {
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {});
    const avgStressLevel = Object.entries(stressLevelCounts)
      .sort((a, b) => b[1] - a[1])[0][0];
    
    res.json({
      totalSessions,
      averagePressureScore: Math.round(avgPressureScore),
      averageStressLevel: avgStressLevel,
      completionRate: Math.round((completedSessions / totalSessions) * 100),
      averageTimeUsage: Math.round(avgTimeUsage),
      recentSessions: sessions.slice(0, 5).map(s => ({
        problemTitle: s.problemTitle,
        difficulty: s.difficulty,
        pressureScore: s.analysis?.pressureScore,
        stressLevel: s.analysis?.stressLevel,
        completedAt: s.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;
