import express from 'express';
import { authenticate } from '../middleware/auth.js';
import ThoughtAlignment from '../models/ThoughtAlignment.model.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import alignmentAnalysisService from '../services/alignmentAnalysis.service.js';
import cognitiveInsightsService from '../services/cognitiveInsights.service.js';

const router = express.Router();

// Practice problems database (can be moved to separate model later)
const PRACTICE_PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'easy',
    category: 'arrays',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' }
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Only one valid answer exists']
  },
  {
    id: 'reverse-linked-list',
    title: 'Reverse Linked List',
    difficulty: 'easy',
    category: 'linked-lists',
    description: 'Given the head of a singly linked list, reverse the list, and return the reversed list.',
    examples: [
      { input: 'head = [1,2,3,4,5]', output: '[5,4,3,2,1]' },
      { input: 'head = [1,2]', output: '[2,1]' }
    ],
    constraints: ['The number of nodes in the list is the range [0, 5000]', '-5000 <= Node.val <= 5000']
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'easy',
    category: 'stacks',
    description: 'Given a string s containing just the characters \'(\', \')\', \'{\', \'}\', \'[\' and \']\', determine if the input string is valid.',
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' }
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only']
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'easy',
    category: 'searching',
    description: 'Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, return its index. Otherwise, return -1.',
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1' }
    ],
    constraints: ['1 <= nums.length <= 10^4', '-10^4 < nums[i], target < 10^4', 'All integers in nums are unique']
  },
  {
    id: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'medium',
    category: 'arrays',
    description: 'Given an array of intervals where intervals[i] = [starti, endi], merge all overlapping intervals.',
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]' }
    ],
    constraints: ['1 <= intervals.length <= 10^4', 'intervals[i].length == 2']
  },
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'medium',
    category: 'strings',
    description: 'Given a string s, find the length of the longest substring without repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3' }
    ],
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces']
  },
  {
    id: 'word-ladder',
    title: 'Word Ladder',
    difficulty: 'hard',
    category: 'graphs',
    description: 'Given two words, beginWord and endWord, and a dictionary wordList, return the number of words in the shortest transformation sequence from beginWord to endWord.',
    examples: [
      { input: 'beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]', output: '5' }
    ],
    constraints: ['1 <= beginWord.length <= 10', 'endWord.length == beginWord.length']
  },
  {
    id: 'median-sorted-arrays',
    title: 'Median of Two Sorted Arrays',
    difficulty: 'hard',
    category: 'binary-search',
    description: 'Given two sorted arrays nums1 and nums2 of size m and n respectively, return the median of the two sorted arrays.',
    examples: [
      { input: 'nums1 = [1,3], nums2 = [2]', output: '2.00000' },
      { input: 'nums1 = [1,2], nums2 = [3,4]', output: '2.50000' }
    ],
    constraints: ['nums1.length == m', 'nums2.length == n', 'The overall run time complexity should be O(log (m+n))']
  }
];

/**
 * GET /api/cognitive/insights
 * Get dynamic, real-time cognitive insights based on user's metrics
 */
router.get('/insights', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const insights = await cognitiveInsightsService.generateInsights(userId);
    
    res.json({
      success: true,
      insights,
      count: insights.length,
      generatedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error fetching cognitive insights:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to generate insights',
      insights: [] 
    });
  }
});

/**
 * GET /api/cognitive/problems
 * Get list of practice problems
 */
router.get('/problems', authenticate, async (req, res) => {
  try {
    const { difficulty, category, limit = 20 } = req.query;
    
    let problems = [...PRACTICE_PROBLEMS];
    
    // Filter by difficulty
    if (difficulty) {
      problems = problems.filter(p => p.difficulty === difficulty);
    }
    
    // Filter by category
    if (category) {
      problems = problems.filter(p => p.category === category);
    }
    
    // Limit results
    problems = problems.slice(0, parseInt(limit));
    
    res.json({
      problems,
      total: problems.length,
      filters: { difficulty, category }
    });
    
  } catch (error) {
    console.error('Error fetching problems:', error);
    res.status(500).json({ error: 'Failed to fetch problems' });
  }
});

/**
 * GET /api/cognitive/problems/:problemId
 * Get specific problem details
 */
router.get('/problems/:problemId', authenticate, async (req, res) => {
  try {
    const problem = PRACTICE_PROBLEMS.find(p => p.id === req.params.problemId);
    
    if (!problem) {
      return res.status(404).json({ error: 'Problem not found' });
    }
    
    res.json(problem);
    
  } catch (error) {
    console.error('Error fetching problem:', error);
    res.status(500).json({ error: 'Failed to fetch problem' });
  }
});

/**
 * POST /api/cognitive/sessions/start
 * Start new alignment session
 */
router.post('/sessions/start', authenticate, async (req, res) => {
  try {
    const { problemId } = req.body;
    
    const problem = PRACTICE_PROBLEMS.find(p => p.id === problemId);
    if (!problem) {
      return res.status(404).json({ error: 'Problem not found' });
    }
    
    const session = await ThoughtAlignment.create({
      userId: req.user.userId,
      problemId: problem.id,
      problemTitle: problem.title,
      problemDifficulty: problem.difficulty,
      problemCategory: problem.category,
      sessionCompleted: false
    });
    
    res.json({
      sessionId: session._id,
      problem
    });
    
  } catch (error) {
    console.error('Error starting session:', error);
    res.status(500).json({ error: 'Failed to start session' });
  }
});

/**
 * POST /api/cognitive/sessions/:sessionId/thought
 * Submit thought capture (planning phase)
 */
router.post('/sessions/:sessionId/thought', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const {
      explanation,
      approachType,
      plannedSteps,
      expectedTimeComplexity,
      expectedSpaceComplexity,
      identifiedEdgeCases,
      voiceTranscript,
      thinkingDuration,
      captureMethod
    } = req.body;
    
    // Validation
    if (!explanation || !approachType) {
      return res.status(400).json({ error: 'Explanation and approach type are required' });
    }
    
    const session = await ThoughtAlignment.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    if (session.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    // Update session with thought capture
    session.thoughtCapture = {
      explanation,
      approachType,
      plannedSteps: plannedSteps || [],
      expectedTimeComplexity: expectedTimeComplexity || 'Not specified',
      expectedSpaceComplexity: expectedSpaceComplexity || 'Not specified',
      identifiedEdgeCases: identifiedEdgeCases || [],
      voiceTranscript,
      thinkingDuration: thinkingDuration || 0,
      captureMethod: captureMethod || 'text',
      capturedAt: new Date()
    };
    
    await session.save();
    
    res.json({
      message: 'Thought captured successfully',
      session: {
        _id: session._id,
        thoughtCaptured: true,
        canProceedToCoding: true
      }
    });
    
  } catch (error) {
    console.error('Error capturing thought:', error);
    res.status(500).json({ error: 'Failed to capture thought' });
  }
});

/**
 * POST /api/cognitive/sessions/:sessionId/submit
 * Submit code and run alignment analysis
 */
router.post('/sessions/:sessionId/submit', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const {
      code,
      language,
      codingDuration,
      numberOfEdits,
      majorRewrites,
      testResults
    } = req.body;
    
    // Validation
    if (!code || !language) {
      return res.status(400).json({ error: 'Code and language are required' });
    }
    
    const session = await ThoughtAlignment.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    if (session.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    if (!session.thoughtCapture) {
      return res.status(400).json({ error: 'Must capture thought before submitting code' });
    }
    
    // Extract code metrics
    const codeMetrics = alignmentAnalysisService.extractCodeMetrics(code);
    
    // Save implementation
    session.implementation = {
      code,
      language,
      implementedApproach: codeMetrics.hasRecursion ? 'recursive' : 'iterative',
      linesOfCode: codeMetrics.linesOfCode,
      codingDuration: codingDuration || 0,
      numberOfEdits: numberOfEdits || 0,
      majorRewrites: majorRewrites || 0,
      submittedAt: new Date()
    };
    
    // Add test results if provided
    if (testResults) {
      session.isPassed = testResults.passed;
      session.testCasesPassed = testResults.passed || 0;
      session.testCasesTotal = testResults.total || 0;
    }
    
    // Get problem details for analysis
    const problem = PRACTICE_PROBLEMS.find(p => p.id === session.problemId);
    
    // Run AI alignment analysis
    console.log('Running alignment analysis...');
    const analysis = await alignmentAnalysisService.analyzeAlignment(
      session.thoughtCapture,
      session.implementation,
      problem
    );
    
    session.analysis = analysis;
    
    // Calculate SkillTwin metric updates
    const user = await User.findById(req.user.userId);
    const previousMetrics = {
      planningMaturity: user.cognitiveMetrics?.planningMaturity || 50,
      executionDiscipline: user.cognitiveMetrics?.executionDiscipline || 50,
      problemSolvingStability: user.cognitiveMetrics?.problemSolvingStability || 50,
      interviewReadinessFactor: user.cognitiveMetrics?.interviewReadinessFactor || 50
    };
    
    const skillTwinUpdates = alignmentAnalysisService.calculateSkillTwinUpdates(
      analysis.alignmentScore,
      analysis.drifts,
      previousMetrics
    );
    
    session.skillTwinImpact = {
      ...skillTwinUpdates,
      cognitivePatterns: analysis.cognitivePatterns,
      improvementAreas: analysis.improvementAreas
    };
    
    // Calculate session duration
    const thinkingTime = session.thoughtCapture.thinkingDuration || 0;
    const codingTime = session.implementation.codingDuration || 0;
    session.sessionDuration = thinkingTime + codingTime;
    session.sessionCompleted = true;
    
    // Tag skills
    session.skillsTagged = [problem.category, language, 'problem-solving'];
    
    await session.save();
    
    // Update user's cognitive metrics
    if (!user.cognitiveMetrics) {
      user.cognitiveMetrics = {};
    }
    user.cognitiveMetrics.planningMaturity = skillTwinUpdates.planningMaturity;
    user.cognitiveMetrics.executionDiscipline = skillTwinUpdates.executionDiscipline;
    user.cognitiveMetrics.problemSolvingStability = skillTwinUpdates.problemSolvingStability;
    user.cognitiveMetrics.interviewReadinessFactor = skillTwinUpdates.interviewReadinessFactor;
    user.cognitiveMetrics.lastUpdated = new Date();
    
    await user.save();
    
    // Update or create skill for this category
    const skillName = problem.category.charAt(0).toUpperCase() + problem.category.slice(1);
    const categoryMap = {
      'arrays': 'algorithms',
      'linked-lists': 'algorithms',
      'stacks': 'algorithms',
      'searching': 'algorithms',
      'strings': 'algorithms',
      'graphs': 'algorithms',
      'binary-search': 'algorithms'
    };
    
    let skill = await Skill.findOne({ userId: req.user.userId, name: skillName });
    if (!skill) {
      skill = await Skill.create({
        userId: req.user.userId,
        name: skillName,
        category: categoryMap[problem.category] || 'algorithms',
        mastery: analysis.alignmentScore * 0.5,
        stability: skillTwinUpdates.problemSolvingStability * 0.5,
        confidence: analysis.scores.approachAlignment * 0.5,
        retention: 50,
        status: 'developing',
        source: 'cognitive-lab'
      });
    } else {
      // Update skill metrics
      skill.mastery = Math.min(100, skill.mastery + analysis.alignmentScore * 0.1);
      skill.confidence = Math.min(100, skill.confidence + analysis.scores.approachAlignment * 0.1);
      skill.lastPracticedAt = new Date();
      await skill.save();
    }
    
    res.json({
      message: 'Analysis complete',
      sessionId: session._id,
      alignmentScore: analysis.alignmentScore,
      analysis: {
        scores: analysis.scores,
        drifts: analysis.drifts,
        strengths: analysis.strengths,
        weaknesses: analysis.weaknesses,
        recommendations: analysis.recommendations,
        geminiAnalysis: analysis.geminiAnalysis
      },
      skillTwinUpdates: {
        metricsUpdated: skillTwinUpdates.metricsUpdated,
        cognitivePatterns: analysis.cognitivePatterns,
        improvementAreas: analysis.improvementAreas
      },
      skillUpdated: {
        name: skillName,
        mastery: skill.mastery,
        confidence: skill.confidence
      }
    });
    
  } catch (error) {
    console.error('Error submitting code:', error);
    res.status(500).json({ error: error.message || 'Failed to analyze code' });
  }
});

/**
 * GET /api/cognitive/sessions/:sessionId
 * Get session details and results
 */
router.get('/sessions/:sessionId', authenticate, async (req, res) => {
  try {
    const session = await ThoughtAlignment.findById(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    if (session.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    res.json(session);
    
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

/**
 * GET /api/cognitive/sessions
 * Get user's session history
 */
router.get('/sessions', authenticate, async (req, res) => {
  try {
    const { limit = 10, skip = 0, difficulty, completed } = req.query;
    
    const query = { userId: req.user.userId };
    
    if (difficulty) {
      query.problemDifficulty = difficulty;
    }
    
    if (completed !== undefined) {
      query.sessionCompleted = completed === 'true';
    }
    
    const sessions = await ThoughtAlignment.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .select('-thoughtCapture.voiceTranscript -implementation.code');
    
    const total = await ThoughtAlignment.countDocuments(query);
    
    // Calculate statistics
    const completedSessions = sessions.filter(s => s.sessionCompleted);
    const avgAlignment = completedSessions.length > 0
      ? completedSessions.reduce((sum, s) => sum + (s.analysis?.alignmentScore || 0), 0) / completedSessions.length
      : 0;
    
    res.json({
      sessions,
      total,
      stats: {
        totalSessions: total,
        completedSessions: completedSessions.length,
        averageAlignment: Math.round(avgAlignment),
        recentImprovement: completedSessions.length >= 2 
          ? (completedSessions[0].analysis?.alignmentScore || 0) - (completedSessions[1].analysis?.alignmentScore || 0)
          : 0
      }
    });
    
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

/**
 * GET /api/cognitive/stats
 * Get overall cognitive metrics
 */
router.get('/stats', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    const sessions = await ThoughtAlignment.find({ 
      userId: req.user.userId,
      sessionCompleted: true
    }).sort({ createdAt: -1 });
    
    const cognitiveMetrics = user.cognitiveMetrics || {};
    
    // Calculate trends
    const last5Sessions = sessions.slice(0, 5);
    const alignmentTrend = last5Sessions.map(s => s.analysis?.alignmentScore || 0);
    
    res.json({
      cognitiveMetrics: {
        planningMaturity: cognitiveMetrics.planningMaturity || 50,
        executionDiscipline: cognitiveMetrics.executionDiscipline || 50,
        problemSolvingStability: cognitiveMetrics.problemSolvingStability || 50,
        interviewReadinessFactor: cognitiveMetrics.interviewReadinessFactor || 50,
        lastUpdated: cognitiveMetrics.lastUpdated
      },
      sessionStats: {
        totalSessions: sessions.length,
        averageAlignment: sessions.length > 0
          ? Math.round(sessions.reduce((sum, s) => sum + (s.analysis?.alignmentScore || 0), 0) / sessions.length)
          : 0,
        alignmentTrend,
        recentDrifts: sessions.slice(0, 3).flatMap(s => s.analysis?.drifts || [])
      },
      improvements: {
        planningProgress: alignmentTrend.length >= 2 
          ? alignmentTrend[0] - alignmentTrend[alignmentTrend.length - 1]
          : 0,
        commonStrengths: findCommonPatterns(sessions, 'strengths'),
        commonWeaknesses: findCommonPatterns(sessions, 'weaknesses')
      }
    });
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Helper: Find common patterns
const findCommonPatterns = (sessions, field) => {
  const allPatterns = sessions
    .filter(s => s.analysis && s.analysis[field])
    .flatMap(s => s.analysis[field]);
  
  const frequency = {};
  allPatterns.forEach(pattern => {
    frequency[pattern] = (frequency[pattern] || 0) + 1;
  });
  
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([pattern]) => pattern);
};

export default router;
