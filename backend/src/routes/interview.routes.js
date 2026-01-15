import express from 'express';
import InterviewSession from '../models/InterviewSession.model.js';
import { authenticate } from '../middleware/auth.js';
import interviewService from '../services/interview.service.js';

const {
  generateInterviewIntro,
  generateNextQuestion,
  evaluateAnswer,
  generateInterviewSummary,
  generateReplayCommentary,
  COMPANY_CONFIGS
} = interviewService;

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/interview/companies
 * Get available company configurations
 */
router.get('/companies', (req, res) => {
  const companies = Object.keys(COMPANY_CONFIGS).map(name => ({
    name,
    style: COMPANY_CONFIGS[name].style,
    focusAreas: COMPANY_CONFIGS[name].focusAreas
  }));
  res.json(companies);
});

/**
 * POST /api/interview/start
 * Start a new interview session
 */
router.post('/start', async (req, res) => {
  try {
    const { 
      interviewType = 'full-loop',
      targetCompany = 'Generic Tech',
      targetRole = 'Software Engineer',
      difficulty = 'entry'
    } = req.body;
    
    // Get intro for selected company
    const intro = generateInterviewIntro(targetCompany, targetRole);
    
    // Create session
    const session = await InterviewSession.create({
      userId: req.user.userId,
      interviewType,
      targetCompany,
      targetRole,
      difficulty,
      status: 'in-progress',
      currentRound: 1,
      totalRounds: interviewType === 'coding-only' ? 2 : 4,
      interviewerPersona: {
        name: intro.interviewerName,
        style: intro.style,
        company: targetCompany
      },
      startedAt: new Date(),
      exchanges: [],
      replayEvents: [{
        timestamp: new Date(),
        eventType: 'question-asked',
        data: { greeting: intro.greeting },
        aiCommentary: "The interview begins..."
      }]
    });
    
    // Generate first question
    const firstQuestion = await generateNextQuestion(session);
    
    res.json({
      sessionId: session._id,
      greeting: intro.greeting,
      interviewerName: intro.interviewerName,
      firstQuestion,
      currentRound: 1,
      totalRounds: session.totalRounds
    });
  } catch (error) {
    console.error('Interview start error:', error);
    res.status(500).json({ error: 'Failed to start interview', details: error.message });
  }
});

/**
 * POST /api/interview/:sessionId/answer
 * Submit an answer to current question
 */
router.post('/:sessionId/answer', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { question, answer, code, questionType, duration } = req.body;
    
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found' });
    }
    
    if (session.status !== 'in-progress') {
      return res.status(400).json({ error: 'Interview is not in progress' });
    }
    
    // Evaluate the answer
    const evaluation = await evaluateAnswer(
      question, 
      answer, 
      code, 
      questionType,
      session.targetCompany
    );
    
    // Add exchange to session
    const exchange = {
      type: questionType,
      question,
      answer,
      code,
      timestamp: new Date(),
      duration,
      evaluation
    };
    session.exchanges.push(exchange);
    
    // Add replay event
    session.replayEvents.push({
      timestamp: new Date(),
      eventType: 'answer-submitted',
      data: { 
        questionType,
        score: evaluation.score,
        duration
      },
      aiCommentary: evaluation.keyInsight
    });
    
    // Check if we need follow-up or next round
    let nextQuestion = null;
    let interviewComplete = false;
    
    if (evaluation.followUpNeeded && session.exchanges.length < 10) {
      // Generate follow-up
      nextQuestion = await generateNextQuestion(session);
    } else if (session.currentRound < session.totalRounds) {
      // Move to next round
      session.currentRound += 1;
      nextQuestion = await generateNextQuestion(session);
      
      session.replayEvents.push({
        timestamp: new Date(),
        eventType: 'question-asked',
        data: { round: session.currentRound, type: nextQuestion.type },
        aiCommentary: `Moving to round ${session.currentRound}...`
      });
    } else {
      // Interview complete
      interviewComplete = true;
    }
    
    await session.save();
    
    res.json({
      evaluation,
      nextQuestion,
      currentRound: session.currentRound,
      totalRounds: session.totalRounds,
      interviewComplete,
      exchangeCount: session.exchanges.length
    });
  } catch (error) {
    console.error('Answer submission error:', error);
    res.status(500).json({ error: 'Failed to process answer', details: error.message });
  }
});

/**
 * POST /api/interview/:sessionId/complete
 * Complete the interview and get final evaluation
 */
router.post('/:sessionId/complete', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found' });
    }
    
    // Generate final summary
    const summary = await generateInterviewSummary(session);
    
    // Update session
    session.status = 'completed';
    session.completedAt = new Date();
    session.totalDuration = session.completedAt - session.startedAt;
    session.overallScore = summary.overallScore;
    session.verdict = summary.verdict;
    session.scores = {
      communication: summary.communication,
      problemSolving: summary.problemSolving,
      technicalDepth: summary.technicalDepth,
      codeQuality: summary.codeQuality,
      pressureHandling: summary.pressureHandling
    };
    session.aiSummary = {
      strengths: summary.strengths,
      weaknesses: summary.weaknesses,
      recommendations: summary.recommendations,
      readinessAssessment: summary.readinessAssessment,
      comparativeAnalysis: summary.hiringManagerNote
    };
    
    // Add final replay event
    session.replayEvents.push({
      timestamp: new Date(),
      eventType: 'evaluation-complete',
      data: { verdict: summary.verdict, score: summary.overallScore },
      aiCommentary: summary.hiringManagerNote
    });
    
    await session.save();
    
    res.json({
      sessionId: session._id,
      verdict: summary.verdict,
      overallScore: summary.overallScore,
      scores: session.scores,
      summary: session.aiSummary,
      duration: session.totalDuration
    });
  } catch (error) {
    console.error('Interview completion error:', error);
    res.status(500).json({ error: 'Failed to complete interview', details: error.message });
  }
});

/**
 * GET /api/interview/:sessionId
 * Get interview session details
 */
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found' });
    }
    
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get interview', details: error.message });
  }
});

/**
 * GET /api/interview/:sessionId/replay
 * Get replay data with AI commentary
 */
router.get('/:sessionId/replay', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user.userId
    });
    
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found' });
    }
    
    // Generate detailed commentary if not already cached
    let commentary = [];
    if (session.status === 'completed') {
      commentary = await generateReplayCommentary(session);
    }
    
    res.json({
      sessionId: session._id,
      company: session.targetCompany,
      role: session.targetRole,
      duration: session.totalDuration,
      verdict: session.verdict,
      overallScore: session.overallScore,
      exchanges: session.exchanges,
      replayEvents: session.replayEvents,
      commentary,
      scores: session.scores,
      summary: session.aiSummary
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get replay', details: error.message });
  }
});

/**
 * GET /api/interview/sessions/history
 * Get user's interview history
 */
router.get('/sessions/history', async (req, res) => {
  try {
    const sessions = await InterviewSession.find({
      userId: req.user.userId
    })
    .select('targetCompany targetRole status verdict overallScore createdAt totalDuration')
    .sort({ createdAt: -1 })
    .limit(20);
    
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get history', details: error.message });
  }
});

/**
 * POST /api/interview/:sessionId/abandon
 * Abandon an in-progress interview
 */
router.post('/:sessionId/abandon', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const session = await InterviewSession.findOneAndUpdate(
      { _id: sessionId, userId: req.user.userId, status: 'in-progress' },
      { 
        status: 'abandoned',
        completedAt: new Date()
      },
      { new: true }
    );
    
    if (!session) {
      return res.status(404).json({ error: 'Active interview not found' });
    }
    
    res.json({ message: 'Interview abandoned', sessionId });
  } catch (error) {
    res.status(500).json({ error: 'Failed to abandon interview', details: error.message });
  }
});

export default router;
