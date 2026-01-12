import express from 'express';
import geminiService from '../services/gemini.service.js';
import githubService from '../services/github.service.js';

const router = express.Router();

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

export default router;
