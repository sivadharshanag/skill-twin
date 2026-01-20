import express from 'express';
import { authenticate } from '../middleware/auth.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import githubService from '../services/github.service.js';
import leetcodeService from '../services/leetcode.service.js';

const router = express.Router();

/**
 * GitHub Integration Routes
 */

// Connect GitHub with username (local dev - uses public API)
router.post('/github/connect-token', authenticate, async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'GitHub username is required' });
    }
    
    // Fetch GitHub data using public API
    const [profile, repos] = await Promise.all([
      githubService.getUserProfile(username),
      githubService.getUserRepos(username),
    ]);
    
    // Get contribution calendar (requires GraphQL, may need token)
    let contributions = { contributions: [], totalContributions: 0, currentStreak: 0, longestStreak: 0 };
    try {
      contributions = await githubService.getContributionCalendar(username);
    } catch (error) {
      console.log('Could not fetch contribution calendar (requires auth token in .env)');
    }
    
    // Extract languages
    const languageCounts = {};
    repos.forEach(repo => {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
      }
    });
    
    const languages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([language, count]) => ({ language, count }));
    
    // Update user with GitHub data
    await User.findByIdAndUpdate(
      req.user.userId,
      {
        githubUsername: username,
        githubVerified: true,
        githubStats: {
          repos: profile.public_repos,
          followers: profile.followers,
          contributions: contributions.totalContributions,
        },
        githubData: {
          profile: {
            name: profile.name,
            avatar: profile.avatar_url,
            bio: profile.bio,
          },
          languages,
          contributions: contributions.contributions,
          currentStreak: contributions.currentStreak,
          longestStreak: contributions.longestStreak,
          lastSynced: new Date(),
        },
      },
      { new: true }
    );
    
    // Auto-create skills from GitHub languages
    const skillPromises = languages.slice(0, 5).map(async ({ language }) => {
      const existing = await Skill.findOne({ userId: req.user.userId, name: language });
      
      if (!existing) {
        return Skill.create({
          userId: req.user.userId,
          name: language,
          category: 'languages',
          mastery: 50,
          stability: 40,
          confidence: 45,
          retention: 50,
          status: 'developing',
          source: 'github',
        });
      }
      
      return null;
    });
    
    await Promise.all(skillPromises);
    
    res.json({
      message: 'GitHub account connected successfully',
      github: {
        username,
        repos: repos.length,
        languages: languages.length,
      },
    });
  } catch (error) {
    console.error('Error connecting GitHub:', error);
    res.status(500).json({ error: error.message || 'Failed to connect GitHub account' });
  }
});

// Get GitHub OAuth URL (for production use after hosting)
router.get('/github/auth-url', authenticate, async (req, res) => {
  try {
    const state = req.user.userId; // Use userId as state for verification
    const authUrl = githubService.getAuthUrl(state);
    
    res.json({ authUrl });
  } catch (error) {
    console.error('Error generating GitHub auth URL:', error);
    res.status(500).json({ error: 'Failed to generate GitHub auth URL' });
  }
});

// GitHub OAuth callback
router.post('/github/callback', authenticate, async (req, res) => {
  try {
    const { code, state } = req.body;
    
    // Verify state matches user ID
    if (state !== req.user.userId) {
      return res.status(400).json({ error: 'Invalid state parameter' });
    }
    
    // Exchange code for access token
    const accessToken = await githubService.exchangeCodeForToken(code);
    
    // Get user profile
    const githubUser = await githubService.getAuthenticatedUser(accessToken);
    
    // Fetch complete GitHub data
    const [profile, repos, contributions] = await Promise.all([
      githubService.getUserProfile(githubUser.username, accessToken),
      githubService.getUserRepos(githubUser.username, accessToken),
      githubService.getContributionCalendar(githubUser.username, accessToken),
    ]);
    
    // Extract languages
    const languageCounts = {};
    repos.forEach(repo => {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
      }
    });
    
    const languages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([language, count]) => ({ language, count }));
    
    // Update user with GitHub data
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      {
        githubUsername: githubUser.username,
        githubVerified: true,
        githubToken: accessToken,
        githubStats: {
          repos: profile.public_repos,
          followers: profile.followers,
          contributions: contributions.totalContributions,
        },
        githubData: {
          profile: {
            name: githubUser.name,
            avatar: githubUser.avatar,
            bio: profile.bio,
          },
          languages,
          contributions: contributions.contributions,
          currentStreak: contributions.currentStreak,
          longestStreak: contributions.longestStreak,
          lastSynced: new Date(),
        },
      },
      { new: true }
    );
    
    // Auto-create skills from GitHub languages
    const skillPromises = languages.slice(0, 5).map(async ({ language }) => {
      const existing = await Skill.findOne({ userId: req.user.userId, name: language });
      
      if (!existing) {
        return Skill.create({
          userId: req.user.userId,
          name: language,
          category: 'languages',
          mastery: 50,
          stability: 40,
          confidence: 45,
          retention: 50,
          status: 'developing',
          source: 'github',
        });
      }
      
      return null;
    });
    
    await Promise.all(skillPromises);
    
    res.json({
      message: 'GitHub account connected successfully',
      github: {
        username: githubUser.username,
        contributions: contributions.totalContributions,
        currentStreak: contributions.currentStreak,
        repos: repos.length,
      },
    });
  } catch (error) {
    console.error('Error connecting GitHub:', error);
    res.status(500).json({ error: error.message || 'Failed to connect GitHub account' });
  }
});

// Disconnect GitHub
router.delete('/github', authenticate, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, {
      githubUsername: '',
      githubVerified: false,
      githubToken: '',
      githubStats: {
        repos: 0,
        followers: 0,
        contributions: 0,
      },
      githubData: null,
    });
    
    res.json({ message: 'GitHub account disconnected' });
  } catch (error) {
    console.error('Error disconnecting GitHub:', error);
    res.status(500).json({ error: 'Failed to disconnect GitHub' });
  }
});

// Sync GitHub data (manual refresh)
router.post('/github/sync', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('+githubToken');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: 'User not found' 
      });
    }
    
    if (!user.githubVerified || !user.githubToken) {
      return res.status(400).json({ 
        success: false,
        error: 'GitHub account not connected. Please connect your GitHub account first.' 
      });
    }
    
    // Fetch updated data
    const [profile, repos, contributions] = await Promise.all([
      githubService.getUserProfile(user.githubUsername, user.githubToken),
      githubService.getUserRepos(user.githubUsername, user.githubToken),
      githubService.getContributionCalendar(user.githubUsername, user.githubToken),
    ]);
    
    // Extract languages
    const languageCounts = {};
    repos.forEach(repo => {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
      }
    });
    
    const languages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([language, count]) => ({ language, count }));
    
    // Update user
    await User.findByIdAndUpdate(req.user.userId, {
      githubStats: {
        repos: profile.public_repos,
        followers: profile.followers,
        contributions: contributions.totalContributions,
      },
      githubData: {
        profile: {
          name: profile.name,
          avatar: profile.avatar_url,
          bio: profile.bio,
        },
        languages,
        contributions: contributions.contributions,
        currentStreak: contributions.currentStreak,
        longestStreak: contributions.longestStreak,
        lastSynced: new Date(),
      },
    });
    
    res.json({
      success: true,
      message: 'GitHub data synced successfully',
      contributions: contributions.totalContributions,
      currentStreak: contributions.currentStreak,
    });
  } catch (error) {
    console.error('Error syncing GitHub:', error);
    
    // Handle specific GitHub API errors
    if (error.response?.status === 401) {
      return res.status(400).json({ 
        success: false,
        error: 'GitHub authentication expired. Please reconnect your GitHub account.' 
      });
    }
    
    if (error.response?.status === 404) {
      return res.status(400).json({ 
        success: false,
        error: 'GitHub user not found. Please check your username and reconnect.' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: error.message || 'Failed to sync GitHub data. Please try again later.' 
    });
  }
});

/**
 * LeetCode Integration Routes
 */

// Connect LeetCode account
router.post('/leetcode/connect', authenticate, async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'LeetCode username is required' });
    }
    
    // Fetch LeetCode data
    const data = await leetcodeService.getCompleteData(username);
    
    // Update user
    await User.findByIdAndUpdate(req.user.userId, {
      leetcodeUsername: username,
      leetcodeVerified: true,
      leetcodeStats: {
        solved: data.profile.problemsSolved.all,
        easy: data.profile.problemsSolved.easy,
        medium: data.profile.problemsSolved.medium,
        hard: data.profile.problemsSolved.hard,
        ranking: data.profile.ranking || 0,
      },
      leetcodeData: {
        profile: data.profile,
        contributions: data.calendar.contributions,
        currentStreak: data.calendar.currentStreak,
        longestStreak: data.calendar.longestStreak,
        contest: data.contest,
        lastSynced: new Date(),
      },
    });
    
    // Auto-create algorithm skills
    const skills = leetcodeService.extractSkills(data);
    const skillPromises = skills.map(async (skillData) => {
      const existing = await Skill.findOne({ 
        userId: req.user.userId, 
        name: skillData.name 
      });
      
      if (!existing) {
        return Skill.create({
          userId: req.user.userId,
          ...skillData,
        });
      }
      
      return null;
    });
    
    await Promise.all(skillPromises);
    
    res.json({
      message: 'LeetCode account connected successfully',
      leetcode: {
        username,
        problemsSolved: data.profile.problemsSolved.all,
        currentStreak: data.calendar.currentStreak,
        ranking: data.profile.ranking,
      },
    });
  } catch (error) {
    console.error('Error connecting LeetCode:', error);
    res.status(500).json({ error: error.message || 'Failed to connect LeetCode account' });
  }
});

// Disconnect LeetCode
router.delete('/leetcode', authenticate, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, {
      leetcodeUsername: '',
      leetcodeVerified: false,
      leetcodeStats: {
        solved: 0,
        easy: 0,
        medium: 0,
        hard: 0,
        ranking: 0,
      },
      leetcodeData: null,
    });
    
    res.json({ message: 'LeetCode account disconnected' });
  } catch (error) {
    console.error('Error disconnecting LeetCode:', error);
    res.status(500).json({ error: 'Failed to disconnect LeetCode' });
  }
});

// Sync LeetCode data
router.post('/leetcode/sync', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user.leetcodeVerified || !user.leetcodeUsername) {
      return res.status(400).json({ error: 'LeetCode account not connected' });
    }
    
    // Fetch updated data
    const data = await leetcodeService.getCompleteData(user.leetcodeUsername);
    
    // Update user
    await User.findByIdAndUpdate(req.user.userId, {
      leetcodeStats: {
        solved: data.profile.problemsSolved.all,
        easy: data.profile.problemsSolved.easy,
        medium: data.profile.problemsSolved.medium,
        hard: data.profile.problemsSolved.hard,
        ranking: data.profile.ranking || 0,
      },
      leetcodeData: {
        profile: data.profile,
        contributions: data.calendar.contributions,
        currentStreak: data.calendar.currentStreak,
        longestStreak: data.calendar.longestStreak,
        contest: data.contest,
        lastSynced: new Date(),
      },
    });
    
    res.json({
      message: 'LeetCode data synced successfully',
      problemsSolved: data.profile.problemsSolved.all,
      currentStreak: data.calendar.currentStreak,
    });
  } catch (error) {
    console.error('Error syncing LeetCode:', error);
    res.status(500).json({ error: 'Failed to sync LeetCode data' });
  }
});

// Get integration status
router.get('/status', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    res.json({
      github: {
        connected: user.githubVerified || false,
        username: user.githubUsername || null,
        stats: user.githubStats || null,
        data: user.githubData || null,
        lastSynced: user.githubData?.lastSynced || null,
      },
      leetcode: {
        connected: user.leetcodeVerified || false,
        username: user.leetcodeUsername || null,
        stats: user.leetcodeStats || null,
        data: user.leetcodeData || null,
        lastSynced: user.leetcodeData?.lastSynced || null,
      },
    });
  } catch (error) {
    console.error('Error getting integration status:', error);
    res.status(500).json({ error: 'Failed to get integration status' });
  }
});

export default router;
