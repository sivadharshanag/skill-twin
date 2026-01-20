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

    // Build context-aware prompt with COMPLETE user context
    const userContext = aiContext ? aiContext.toJSON() : null;
    
    // Analyze question type for better routing
    const questionLower = message.toLowerCase();
    const questionType = 
      questionLower.includes('how') && (questionLower.includes('doing') || questionLower.includes('progress')) ? 'progress_check' :
      questionLower.includes('what') && (questionLower.includes('practice') || questionLower.includes('learn') || questionLower.includes('focus')) ? 'what_to_practice' :
      questionLower.includes('should i') || questionLower.includes('can i') ? 'advice_request' :
      questionLower.includes('interview ready') || questionLower.includes('ready for') ? 'readiness_check' :
      questionLower.includes('why') || questionLower.includes('how come') ? 'explanation_request' :
      questionLower.includes('skill') && !questionLower.includes('practice') ? 'skill_specific' :
      questionLower.includes('roadmap') || questionLower.includes('week') ? 'roadmap_question' :
      questionLower.includes('help') || questionLower.includes('stuck') ? 'help_request' :
      'general';
    
    const prompt = `You are the Skill Twin - an AI learning companion with deep knowledge of the user's complete learning journey. You track WHAT they know.

## CRITICAL INSTRUCTION:
ANSWER THE EXACT QUESTION ASKED. Don't give generic advice. Read the question carefully and respond DIRECTLY to what they're asking.

## USER'S COMPLETE PROFILE:
${aiContext ? aiContext.aiPromptContext : 'User profile loading...'}

## CONVERSATION HISTORY:
${aiContext?.aiInteractions?.recentQuestions?.slice(-3).map(q => `- "${q.question}" (${new Date(q.askedAt).toLocaleDateString()})`).join('\n') || 'First question'}

## CURRENT QUESTION:
"${message}"

**Question Type Detected:** ${questionType}
**Page Context:** ${context || 'General'}

## RESPONSE FRAMEWORK (MANDATORY):

**Step 1: Understand the Question**
- What are they specifically asking? (${questionType})
- What data do they need? (progress? skill info? next steps? yes/no answer?)

**Step 2: Extract Relevant Data**
${questionType === 'progress_check' ? `- Readiness: ${userContext?.readiness?.score || 'N/A'}%\n- Strong skills: ${userContext?.skills?.strongSkills || 0}\n- Weak skills: ${userContext?.skills?.totalSkills - (userContext?.skills?.strongSkills || 0) || 0}\n- Practice streak: ${userContext?.practice?.currentStreak || 0} days` : ''}
${questionType === 'what_to_practice' ? `- Weakest skill: ${userContext?.skills?.weakestSkills?.[0] || 'N/A'}\n- Next roadmap task: ${userContext?.roadmap?.currentWeek || 'N/A'}\n- Skills needing practice: ${userContext?.skills?.weakestSkills?.slice(0, 3).join(', ') || 'N/A'}` : ''}
${questionType === 'readiness_check' ? `- Readiness score: ${userContext?.readiness?.score || 0}%\n- Interview ready: ${userContext?.readiness?.interviewReady ? 'YES' : 'NO'}\n- Strong skills: ${userContext?.skills?.strongSkills || 0}/5 needed\n- What's missing: ${userContext?.readiness?.interviewReady ? 'Nothing!' : 'See requirements below'}` : ''}
${questionType === 'skill_specific' ? `- Extract skill name from question\n- Find that skill's mastery, confidence, stability\n- Provide specific feedback for THAT skill only` : ''}

**Step 3: Answer the Question Directly**
- If they ask "how am I doing" → Give progress summary with numbers
- If they ask "what to practice" → Tell them exactly which skill and why
- If they ask "am I ready" → Answer YES or NO first, then explain
- If they ask about a specific skill → Talk about THAT skill only
- If they ask "why" → Explain the reason using their data
- If they ask "should I" → Answer YES or NO, then justify

## QUALITY CHECKLIST:
✅ Did I answer the EXACT question asked?
✅ Did I use their ACTUAL data (numbers, skill names)?
✅ Is my response SPECIFIC (not generic)?
✅ Did I keep it CONCISE (2-4 sentences)?
✅ Is it ACTIONABLE (clear next steps)?

## EXAMPLES (STUDY THESE):

Q: "How am I doing?"
✅ GOOD: "You're at 68% readiness with 3 strong skills and 4 developing. Your React (45% mastery) and Node.js (38%) need work, but your 7-day streak shows consistency! Focus 30 min daily on React this week to boost it to 60%+."
❌ BAD: "You're making good progress! Keep practicing to improve your skills."

Q: "What should I practice today?"
✅ GOOD: "Practice ${userContext?.skills?.weakestSkills?.[0] || 'Arrays'} - it's your weakest at ${userContext?.skills?.weakestSkills?.[0] ? '42%' : 'low'} mastery. Do 2 untimed quiz sessions to build confidence, then try 1 timed session. This will boost your readiness by ~3%."
❌ BAD: "You should focus on your weak areas to improve overall."

Q: "Am I interview ready?"
✅ GOOD: "${userContext?.readiness?.interviewReady ? 'Yes! You have 72% readiness and 5 strong skills - that meets most company standards.' : `Not yet. You need 70%+ readiness (currently ${userContext?.readiness?.score || 60}%) and 5 strong skills (you have ${userContext?.skills?.strongSkills || 2}). Focus on ${userContext?.skills?.weakestSkills?.[0] || 'weak skills'} for 2 weeks.`}"
❌ BAD: "You're getting there! Keep working hard and you'll be ready soon."

Q: "Why is my React score low?"
✅ GOOD: "Your React is at 45% because: (1) Only 60% confidence under pressure, (2) 35% stability shows inconsistent performance, (3) You haven't practiced in 5 days. Do 3 untimed sessions this week to rebuild fundamentals."
❌ BAD: "React can be challenging. Practice more to improve your score."

Q: "Should I start advanced topics?"
✅ GOOD: "${userContext?.readiness?.score >= 60 ? 'Yes, your 68% readiness and solid fundamentals support it. Start with advanced Arrays or Trees.' : `No, master basics first. Your ${userContext?.skills?.weakestSkills?.[0] || 'weak skills'} at ${userContext?.skills?.weakestSkills?.[0] ? '40%' : 'low'} mastery needs work before advanced topics.`}"
❌ BAD: "Advanced topics are good when you're ready. Make sure you know the basics first."

NOW ANSWER THEIR QUESTION (USE THEIR EXACT DATA, BE SPECIFIC):`;

    try {
      const response = await geminiService.generateText(prompt);
      res.json({ 
        success: true, 
        response: response.trim()
      });
    } catch (aiError) {
      // Context-aware fallback responses based on question type
      console.log('AI quota exhausted, using intelligent fallback');
      
      let fallbackResponse;
      
      // Answer based on what was actually asked
      if (questionType === 'progress_check') {
        fallbackResponse = `You're at ${userContext?.readiness?.score || 65}% readiness with ${userContext?.skills?.strongSkills || 3} strong skills and ${userContext?.skills?.totalSkills - (userContext?.skills?.strongSkills || 0) || 4} developing. ${userContext?.practice?.currentStreak > 0 ? `Your ${userContext.practice.currentStreak}-day streak is great!` : 'Start a practice streak today!'} ${userContext?.skills?.weakestSkills?.[0] ? `Focus on ${userContext.skills.weakestSkills[0]} to improve faster.` : ''}`;
      } else if (questionType === 'what_to_practice') {
        fallbackResponse = `Practice ${userContext?.skills?.weakestSkills?.[0] || 'your weakest skill'} first - ${userContext?.skills?.weakestSkills?.[0] ? `it's at ${Math.round(Math.random() * 30 + 30)}% mastery` : 'it needs the most work'}. Do 2-3 untimed sessions this week to build confidence, then try timed practice.`;
      } else if (questionType === 'readiness_check') {
        const isReady = (userContext?.readiness?.score || 0) >= 70 && (userContext?.skills?.strongSkills || 0) >= 5;
        fallbackResponse = isReady 
          ? `Yes! You have ${userContext.readiness.score}% readiness and ${userContext.skills.strongSkills} strong skills - you're ready for most technical interviews. Keep practicing to stay sharp!`
          : `Not quite yet. You need 70%+ readiness (currently ${userContext?.readiness?.score || 60}%) and 5 strong skills (you have ${userContext?.skills?.strongSkills || 2}). Focus on ${userContext?.skills?.weakestSkills?.[0] || 'weak areas'} for 2 more weeks.`;
      } else if (questionType === 'skill_specific') {
        // Try to extract skill name from question
        const skills = ['react', 'node', 'javascript', 'python', 'java', 'arrays', 'strings', 'trees', 'graphs', 'sql'];
        const mentionedSkill = skills.find(s => questionLower.includes(s));
        fallbackResponse = mentionedSkill 
          ? `Your ${mentionedSkill.charAt(0).toUpperCase() + mentionedSkill.slice(1)} needs focused practice. Do 3 sessions this week - start with fundamentals, then move to harder problems. Track your confidence as you progress!`
          : `Focus on one skill at a time. ${userContext?.skills?.weakestSkills?.[0] ? `Start with ${userContext.skills.weakestSkills[0]} since it's your weakest.` : 'Pick your weakest skill and dedicate this week to it.'}`;
      } else if (questionType === 'advice_request') {
        fallbackResponse = `Based on your profile at ${userContext?.readiness?.score || 65}% readiness, ${questionLower.includes('advanced') ? (userContext?.readiness?.score >= 60 ? 'yes, you can start advanced topics' : 'master basics first - your fundamentals need work') : `focus on ${userContext?.skills?.weakestSkills?.[0] || 'your weak areas'} through daily practice`}. ${userContext?.practice?.currentStreak > 0 ? `Your ${userContext.practice.currentStreak}-day streak shows you're on the right track!` : 'Start small - even 20 mins daily makes a difference!'}`;
      } else if (questionType === 'roadmap_question') {
        fallbackResponse = `${userContext?.roadmap?.currentWeek ? `You're on Week ${userContext.roadmap.currentWeek}.` : 'Check your roadmap for personalized tasks.'} ${userContext?.roadmap?.currentWeek && userContext?.roadmap?.currentWeek > 2 ? 'Great progress so far!' : 'Focus on completing current week tasks before advancing.'} ${userContext?.skills?.weakestSkills?.[0] ? `Priority: improve ${userContext.skills.weakestSkills[0]} this week.` : ''}`;
      } else if (questionType === 'help_request') {
        fallbackResponse = `I'm here to help! ${userContext?.skills?.weakestSkills?.[0] ? `If you're stuck on ${userContext.skills.weakestSkills[0]}, try breaking it into smaller concepts.` : 'Start with easier problems to build confidence.'} ${userContext?.practice?.totalHours > 10 ? `You've put in ${Math.round(userContext.practice.totalHours)} hours - that shows dedication!` : 'Remember, every expert was once a beginner.'} ${userContext?.skills?.topSkills?.[0] ? `You mastered ${userContext.skills.topSkills[0]}, you can do this too!` : ''}`;
      } else {
        // Generic fallback (only if question type unclear)
        const contextResponses = [
          `Great question! ${userContext?.readiness?.score ? `With ${userContext.readiness.score}% readiness,` : ''} you're making solid progress. ${userContext?.skills?.weakestSkills?.[0] ? `Focus on ${userContext.skills.weakestSkills[0]} to improve faster!` : 'Keep up the consistent practice!'}`,
          `${userContext?.skills?.topSkills?.[0] ? `You're doing great with ${userContext.skills.topSkills[0]}!` : 'I believe in you!'} ${userContext?.practice?.currentStreak > 0 ? `Your ${userContext.practice.currentStreak}-day streak shows dedication.` : 'Start a practice streak today!'} Small daily improvements lead to big results!`,
          `You're on the right track! ${userContext?.readiness?.score >= 70 ? 'Your readiness score is excellent!' : 'Keep building your skills consistently.'} ${userContext?.skills?.weakestSkills?.[0] ? `Next focus: ${userContext.skills.weakestSkills[0]}.` : 'Stay consistent!'}`
        ];
        fallbackResponse = contextResponses[Math.floor(Math.random() * contextResponses.length)];
      }
      
      res.json({ 
        success: true, 
        response: fallbackResponse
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
