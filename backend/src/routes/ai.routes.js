import express from 'express';
import geminiService from '../services/gemini.service.js';
import githubService from '../services/github.service.js';
import UserAIContext from '../models/UserAIContext.model.js';
import aiContextSyncService from '../services/aiContextSync.service.js';
import { validate, chatSchema } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// In-memory conversation history (in production, use Redis or MongoDB)
const conversationHistory = new Map();

// Maximum messages to keep in history per user
const MAX_HISTORY_LENGTH = 10;

// Clean up old conversations (runs every hour)
setInterval(() => {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  for (const [userId, data] of conversationHistory.entries()) {
    if (data.lastActivity < oneHourAgo) {
      conversationHistory.delete(userId);
    }
  }
}, 60 * 60 * 1000);

// Generate skill insights
// NOW USES AI CONTEXT for comprehensive analysis!
router.post('/insights', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get comprehensive AI context (single query)
    let aiContext = await UserAIContext.findOne({ userId });
    
    // Sync if stale or missing
    if (!aiContext || aiContext.isStale()) {
      console.log('🔄 Syncing AI context for insights generation...');
      await aiContextSyncService.fullSync(userId);
      aiContext = await UserAIContext.findOne({ userId });
    }
    
    if (!aiContext) {
      return res.status(404).json({
        success: false,
        error: 'User context not found'
      });
    }
    
    // Generate insights using complete user context
    const insights = await geminiService.generateSkillInsights(
      aiContext.skills.list,
      aiContext.readiness.score,
      aiContext.skills.weakestSkills?.[0],
      aiContext.skills.topSkills?.[0]
    );
    
    res.json({ success: true, insights });
  } catch (error) {
    console.error('Insights generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate insights',
      message: error.message 
    });
  }
});

// Generate personalized roadmap
router.post('/roadmap', async (req, res) => {
  try {
    const { skills, targetWeeks = 4 } = req.body;
    
    const roadmap = await geminiService.generatePersonalizedRoadmap(skills, targetWeeks);
    
    res.json({ success: true, roadmap });
  } catch (error) {
    console.error('Roadmap generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate roadmap',
      message: error.message 
    });
  }
});

// Analyze coding session
router.post('/analyze-code', async (req, res) => {
  try {
    const { code, language, problemDescription } = req.body;
    
    const analysis = await geminiService.analyzeCodingSession(
      code,
      language,
      problemDescription
    );
    
    res.json({ success: true, analysis });
  } catch (error) {
    console.error('Code analysis error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to analyze code',
      message: error.message 
    });
  }
});

// Analyze GitHub profile
router.post('/github/analyze', async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ 
        success: false, 
        error: 'GitHub username is required' 
      });
    }
    
    const analysis = await githubService.analyzeGitHubProfile(username);
    
    res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('GitHub analysis error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to analyze GitHub profile'
    });
  }
});

// Analyze LeetCode profile
router.post('/leetcode/analyze', async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ 
        success: false, 
        error: 'LeetCode username is required' 
      });
    }
    
    // Use LeetCode public API (GraphQL)
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query userProfile($username: String!) {
            matchedUser(username: $username) {
              username
              submitStats: submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                  submissions
                }
              }
              profile {
                ranking
                reputation
                realName
              }
            }
          }
        `,
        variables: { username }
      })
    });
    
    const data = await response.json();
    
    if (!data.data?.matchedUser) {
      return res.status(404).json({
        success: false,
        error: `LeetCode user '${username}' not found`
      });
    }
    
    const user = data.data.matchedUser;
    const stats = user.submitStats?.acSubmissionNum || [];
    
    const easySolved = stats.find(s => s.difficulty === 'Easy')?.count || 0;
    const mediumSolved = stats.find(s => s.difficulty === 'Medium')?.count || 0;
    const hardSolved = stats.find(s => s.difficulty === 'Hard')?.count || 0;
    const totalSolved = stats.find(s => s.difficulty === 'All')?.count || (easySolved + mediumSolved + hardSolved);
    
    res.json({
      success: true,
      data: {
        username: user.username,
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        ranking: user.profile?.ranking || 0,
        reputation: user.profile?.reputation || 0,
        acceptanceRate: 0, // Would need additional API call
        contributionPoints: 0
      }
    });
  } catch (error) {
    console.error('LeetCode analysis error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to analyze LeetCode profile'
    });
  }
});

// Chat with Skill Twin Robot (for voice interaction)
// NOW USES AI CONTEXT for better responses!
router.post('/chat', authenticate, async (req, res) => {
  try {
    const { message, context } = req.body;
    const userId = req.user.userId;
    
    if (!message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Message is required' 
      });
    }

    // Get AI context (single query, complete user picture)
    let aiContext = await UserAIContext.findOne({ userId });
    
    // If doesn't exist or stale, sync it
    if (!aiContext || aiContext.isStale()) {
      console.log('🔄 AI context stale, refreshing before chat...');
      await aiContextSyncService.fullSync(userId);
      aiContext = await UserAIContext.findOne({ userId });
    }

    // Record this question for continuity
    await aiContextSyncService.recordAIQuestion(userId, message, context || 'chat');

    // Build prompt with COMPLETE user context
    const prompt = `You are a friendly AI Skill Twin robot assistant. You have complete knowledge of the user's learning journey.

${aiContext ? aiContext.aiPromptContext : 'No user context available yet.'}

Recent questions from user:
${aiContext?.aiInteractions?.recentQuestions?.slice(-3).map(q => `- ${q.question}`).join('\n') || 'First question'}

User just asked: "${message}"
${context ? `\nContext: They are on the ${context} page` : ''}

Respond in a friendly, encouraging, and concise way (2-3 sentences max). Be specific using their actual data. Provide actionable advice when relevant. Be conversational and supportive.`;

    try {
      const response = await geminiService.generateText(prompt);
      res.json({ 
        success: true, 
        response: response.trim()
      });
    } catch (aiError) {
      // Fallback responses when API quota is exhausted
      console.log('AI quota exhausted, using context-aware fallback');
      
      const fallbackResponses = [
        `Great question! ${aiContext?.readiness?.score ? `With your readiness at ${aiContext.readiness.score}%` : 'I see'} you're making progress. ${aiContext?.skills?.weakestSkills?.[0] ? `Consider focusing on ${aiContext.skills.weakestSkills[0]} today!` : 'Keep up the great work!'}`,
        `I'm here to help! ${aiContext?.skills?.topSkills?.[0] ? `You're doing great with ${aiContext.skills.topSkills[0]}!` : ''} Remember, small daily improvements lead to big results.`,
        `That's the spirit! ${aiContext?.practice?.currentStreak > 0 ? `Your ${aiContext.practice.currentStreak}-day streak shows dedication!` : 'Start a practice streak today!'} Keep pushing forward!`,
        `You're on the right track! ${aiContext?.velocity?.learningPace ? `Your ${aiContext.velocity.learningPace} learning pace is ${aiContext.velocity.learningPace === 'fast' ? 'impressive' : 'steady'}.` : ''} Keep it up!`,
        `I believe in you! ${aiContext?.readiness?.interviewReady ? 'You\'re interview ready!' : 'Every practice session brings you closer to your goal.'}`
      ];
      
      const randomResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
      
      res.json({ 
        success: true, 
        response: randomResponse
      });
    }
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process chat message',
      message: error.message 
    });
  }
});

export default router;
