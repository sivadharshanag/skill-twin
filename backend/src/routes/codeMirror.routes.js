import express from 'express';
import { authenticate } from '../middleware/auth.js';
import CodeMirror from '../models/CodeMirror.model.js';
import ThoughtAlignment from '../models/ThoughtAlignment.model.js';
import codeMirrorService from '../services/codeMirror.service.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

/**
 * POST /api/code-mirror/trace
 * Start execution trace for code
 */
router.post('/trace', async (req, res) => {
  try {
    const { code, language, sessionId } = req.body;
    
    if (!code || !language) {
      return res.status(400).json({ error: 'Code and language are required' });
    }
    
    // Get planned steps from session if available
    let plannedSteps = [];
    let session = null;
    
    if (sessionId) {
      session = await ThoughtAlignment.findById(sessionId);
      if (session && session.thoughtCapture) {
        plannedSteps = session.thoughtCapture.plannedSteps || [];
      }
    }
    
    // Simulate execution (in production, use proper sandbox)
    const executionTrace = await codeMirrorService.simulateExecution(code, language);
    
    // Analyze execution vs plan
    const analysis = await codeMirrorService.analyzeExecution(
      code,
      language,
      plannedSteps,
      executionTrace
    );
    
    // Save trace to database
    const trace = await CodeMirror.create({
      userId: req.user.userId,
      sessionId: sessionId || null,
      problemId: session?.problemId || 'standalone',
      code,
      language,
      executionSteps: executionTrace.steps,
      totalSteps: executionTrace.totalSteps,
      executionTime: executionTrace.executionTime,
      plannedExecutionFlow: plannedSteps.map((step, i) => ({
        stepNumber: i + 1,
        description: step.description,
        expectedVariables: []
      })),
      alignment: analysis.alignment,
      insights: analysis.insights,
      visualization: {
        maxCallStackDepth: 1,
        loopIterations: [],
        branchingPaths: []
      },
      status: executionTrace.status
    });
    
    res.json({
      traceId: trace._id,
      executionSteps: executionTrace.steps,
      totalSteps: executionTrace.totalSteps,
      executionTime: executionTrace.executionTime,
      alignment: analysis.alignment,
      insights: analysis.insights,
      summary: analysis.summary
    });
    
  } catch (error) {
    console.error('Error creating execution trace:', error);
    res.status(500).json({ error: 'Failed to trace code execution' });
  }
});

/**
 * GET /api/code-mirror/trace/:traceId
 * Get execution trace details
 */
router.get('/trace/:traceId', async (req, res) => {
  try {
    const trace = await CodeMirror.findById(req.params.traceId);
    
    if (!trace) {
      return res.status(404).json({ error: 'Trace not found' });
    }
    
    if (trace.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    res.json(trace);
    
  } catch (error) {
    console.error('Error fetching trace:', error);
    res.status(500).json({ error: 'Failed to fetch trace' });
  }
});

/**
 * GET /api/code-mirror/traces
 * Get user's execution traces
 */
router.get('/traces', async (req, res) => {
  try {
    const { limit = 20, skip = 0, sessionId } = req.query;
    
    const query = { userId: req.user.userId };
    if (sessionId) {
      query.sessionId = sessionId;
    }
    
    const traces = await CodeMirror.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .select('-executionSteps'); // Exclude large field for list view
    
    const total = await CodeMirror.countDocuments(query);
    
    res.json({
      traces,
      total,
      hasMore: skip + traces.length < total
    });
    
  } catch (error) {
    console.error('Error fetching traces:', error);
    res.status(500).json({ error: 'Failed to fetch traces' });
  }
});

/**
 * POST /api/code-mirror/step
 * Execute single step (for step-by-step debugging)
 */
router.post('/step', async (req, res) => {
  try {
    const { traceId, stepNumber } = req.body;
    
    const trace = await CodeMirror.findById(traceId);
    
    if (!trace) {
      return res.status(404).json({ error: 'Trace not found' });
    }
    
    if (trace.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const step = trace.executionSteps[stepNumber - 1];
    
    if (!step) {
      return res.status(404).json({ error: 'Step not found' });
    }
    
    res.json({
      step,
      hasNext: stepNumber < trace.totalSteps,
      hasPrevious: stepNumber > 1
    });
    
  } catch (error) {
    console.error('Error fetching step:', error);
    res.status(500).json({ error: 'Failed to fetch step' });
  }
});

/**
 * GET /api/code-mirror/stats
 * Get execution statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const traces = await CodeMirror.find({ userId });
    
    const stats = {
      totalTraces: traces.length,
      averageFlowAlignment: traces.reduce((sum, t) => sum + (t.alignment?.flowAlignment || 0), 0) / traces.length || 0,
      totalBugsFound: traces.reduce((sum, t) => sum + (t.insights?.potentialBugs?.length || 0), 0),
      totalLogicErrors: traces.reduce((sum, t) => sum + (t.insights?.logicErrors?.length || 0), 0),
      recentTraces: traces.slice(0, 5).map(t => ({
        id: t._id,
        language: t.language,
        flowAlignment: t.alignment?.flowAlignment || 0,
        createdAt: t.createdAt
      }))
    };
    
    res.json(stats);
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
