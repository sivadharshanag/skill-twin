import express from 'express';
import geminiService from '../services/gemini.service.js';
import githubService from '../services/github.service.js';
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
router.post('/insights', async (req, res) => {
  try {
    const { skills, readinessScore, weakestSkill, strongestSkill } = req.body;
    
    const insights = await geminiService.generateSkillInsights(
      skills,
      readinessScore,
      weakestSkill,
      strongestSkill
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
router.post('/chat', async (req, res) => {
  try {
    const { message, skills, readinessScore, context } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Message is required' 
      });
    }

    // Build context for AI
    const skillsSummary = skills?.map(s => `${s.name}: ${s.mastery}% mastery, ${s.status} status`).join(', ') || 'No skills yet';
    const prompt = `You are a friendly AI Skill Twin robot assistant. The user is talking to you about their programming skills.

Current user stats:
- Readiness Score: ${readinessScore || 0}%
- Skills: ${skillsSummary}
${context ? `\nAdditional context: ${context}` : ''}

User said: "${message}"

Respond in a friendly, encouraging, and concise way (2-3 sentences max). Focus on their skills and provide actionable advice when relevant. Be conversational and supportive.`;

    try {
      const response = await geminiService.generateText(prompt);
      res.json({ 
        success: true, 
        response: response.trim()
      });
    } catch (aiError) {
      // Fallback responses when API quota is exhausted
      console.log('AI quota exhausted, using fallback response');
      
      const weakSkills = skills?.filter(s => s.status === 'weak') || [];
      const strongSkills = skills?.filter(s => s.status === 'strong') || [];
      
      const fallbackResponses = [
        `Great question! With your readiness at ${readinessScore || 0}%, I'd suggest focusing on consistent daily practice. ${weakSkills.length > 0 ? `Your ${weakSkills[0]?.name} could use some attention!` : 'Keep up the great work!'}`,
        `I'm here to help! ${strongSkills.length > 0 ? `You're doing great with ${strongSkills[0]?.name}!` : ''} Remember, small daily improvements lead to big results.`,
        `That's the spirit! Practice makes perfect. ${weakSkills.length > 0 ? `Consider spending 20 minutes on ${weakSkills[0]?.name} today.` : 'Try challenging yourself with harder problems!'}`,
        `You're on the right track! Your dedication to improvement is admirable. Keep pushing forward and you'll reach your goals!`,
        `I believe in you! Every expert was once a beginner. Focus on one skill at a time and celebrate small wins.`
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
