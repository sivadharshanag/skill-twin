import express from 'express';
import { authenticate } from '../middleware/auth.js';
import UserAIContext from '../models/UserAIContext.model.js';
import aiContextSyncService from '../services/aiContextSync.service.js';

const router = express.Router();

/**
 * GET /api/ai-context - Get complete AI context for current user
 * Use: Before AI requests to provide context
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get or create context
    let context = await UserAIContext.findOne({ userId });
    
    // If doesn't exist or is stale, do full sync
    if (!context || context.isStale()) {
      console.log('AI context is stale or missing, performing full sync...');
      context = await aiContextSyncService.fullSync(userId);
    }
    
    res.json({
      success: true,
      context,
      // Formatted string ready for AI prompts
      promptContext: context.aiPromptContext
    });
    
  } catch (error) {
    console.error('Error fetching AI context:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching AI context',
      error: error.message
    });
  }
});

/**
 * POST /api/ai-context/sync - Force full sync of AI context
 * Use: After major data changes or on user request
 */
router.post('/sync', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log(`🔄 Manual AI context sync requested for user ${userId}`);
    const context = await aiContextSyncService.fullSync(userId);
    
    res.json({
      success: true,
      message: 'AI context synced successfully',
      context
    });
    
  } catch (error) {
    console.error('Error syncing AI context:', error);
    res.status(500).json({
      success: false,
      message: 'Error syncing AI context',
      error: error.message
    });
  }
});

/**
 * POST /api/ai-context/sync-section - Sync specific section
 * Use: For incremental updates (faster than full sync)
 */
router.post('/sync-section', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { section } = req.body; // 'profile', 'skills', 'practice', 'readiness', etc.
    
    if (!section) {
      return res.status(400).json({
        success: false,
        message: 'Section name required'
      });
    }
    
    // Call appropriate sync method
    switch (section) {
      case 'profile':
        await aiContextSyncService.syncProfile(userId);
        break;
      case 'skills':
        await aiContextSyncService.syncSkills(userId);
        break;
      case 'practice':
        await aiContextSyncService.syncPractice(userId);
        break;
      case 'readiness':
        await aiContextSyncService.syncReadiness(userId);
        break;
      case 'integrations':
        await aiContextSyncService.syncIntegrations(userId);
        break;
      case 'roadmap':
        await aiContextSyncService.syncRoadmap(userId);
        break;
      case 'simulations':
        await aiContextSyncService.syncSimulations(userId);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: `Unknown section: ${section}`
        });
    }
    
    res.json({
      success: true,
      message: `${section} synced to AI context`
    });
    
  } catch (error) {
    console.error('Error syncing section:', error);
    res.status(500).json({
      success: false,
      message: 'Error syncing section',
      error: error.message
    });
  }
});

/**
 * GET /api/ai-context/prompt - Get formatted context string for AI prompts
 * Use: Quick access to prompt-ready context
 */
router.get('/prompt', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    let context = await UserAIContext.findOne({ userId });
    
    if (!context) {
      // First time - do full sync
      context = await aiContextSyncService.fullSync(userId);
    }
    
    res.json({
      success: true,
      prompt: context.aiPromptContext,
      lastUpdated: context.lastUpdated
    });
    
  } catch (error) {
    console.error('Error getting prompt context:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting prompt context',
      error: error.message
    });
  }
});

/**
 * POST /api/ai-context/record-question - Record AI interaction
 * Use: After AI chat to maintain conversation context
 */
router.post('/record-question', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { question, context } = req.body;
    
    if (!question) {
      return res.status(400).json({
        success: false,
        message: 'Question required'
      });
    }
    
    await aiContextSyncService.recordAIQuestion(userId, question, context || 'general');
    
    res.json({
      success: true,
      message: 'Question recorded'
    });
    
  } catch (error) {
    console.error('Error recording question:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording question',
      error: error.message
    });
  }
});

export default router;
