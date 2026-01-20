/**
 * REGULATION ENGINE API ROUTES
 * 
 * These endpoints expose regulation decisions to the frontend
 * WITHOUT exposing the internal logic
 */

import express from 'express';
import regulationEngine from '../services/regulationEngine.service.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/regulation/practice-eligibility/:mode
 * @desc    Check if user can access a practice mode
 * @access  Private
 */
router.get('/practice-eligibility/:mode', authenticateToken, async (req, res) => {
  try {
    const { mode } = req.params;
    const { skillName } = req.query;

    const eligibility = await regulationEngine.checkPracticeModeEligibility(
      req.user.userId,
      mode,
      skillName
    );

    res.json({
      success: true,
      mode,
      skillName: skillName || 'general',
      ...eligibility
    });
  } catch (error) {
    console.error('Practice eligibility check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check practice eligibility',
      allowed: true // Fail open
    });
  }
});

/**
 * @route   GET /api/regulation/roadmap-progression/:weekNumber
 * @desc    Check if user can progress to a specific week
 * @access  Private
 */
router.get('/roadmap-progression/:weekNumber', authenticateToken, async (req, res) => {
  try {
    const weekNumber = parseInt(req.params.weekNumber);

    const progression = await regulationEngine.checkRoadmapProgression(
      req.user.userId,
      weekNumber
    );

    res.json({
      success: true,
      weekNumber,
      ...progression
    });
  } catch (error) {
    console.error('Roadmap progression check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check roadmap progression',
      allowed: true // Fail open
    });
  }
});

/**
 * @route   POST /api/regulation/adapt-difficulty
 * @desc    Get recommended difficulty for next practice session
 * @access  Private
 */
router.post('/adapt-difficulty', authenticateToken, async (req, res) => {
  try {
    const { skillName, currentDifficulty } = req.body;

    const adaptation = await regulationEngine.adaptDifficulty(
      req.user.userId,
      skillName,
      currentDifficulty
    );

    res.json({
      success: true,
      skillName,
      ...adaptation
    });
  } catch (error) {
    console.error('Difficulty adaptation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to adapt difficulty',
      difficulty: 'medium' // Safe default
    });
  }
});

/**
 * @route   GET /api/regulation/feature-access/:featureName
 * @desc    Check if user has access to a specific feature
 * @access  Private
 */
router.get('/feature-access/:featureName', authenticateToken, async (req, res) => {
  try {
    const { featureName } = req.params;

    const access = await regulationEngine.checkFeatureAccess(
      req.user.userId,
      featureName
    );

    res.json({
      success: true,
      feature: featureName,
      ...access
    });
  } catch (error) {
    console.error('Feature access check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check feature access',
      allowed: true // Fail open
    });
  }
});

/**
 * @route   GET /api/regulation/intervention-message
 * @desc    Get smart intervention guidance for current context
 * @access  Private
 */
router.get('/intervention-message', authenticateToken, async (req, res) => {
  try {
    const { context } = req.query;

    const intervention = await regulationEngine.generateInterventionMessage(
      req.user.userId,
      context || 'general'
    );

    res.json({
      success: true,
      ...intervention
    });
  } catch (error) {
    console.error('Intervention message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate intervention message',
      priority: 'low',
      message: 'Keep learning!'
    });
  }
});

/**
 * @route   GET /api/regulation/dashboard
 * @desc    Get all regulation statuses for dashboard view
 * @access  Private
 */
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // Get multiple regulation checks in parallel
    const [
      timedEligibility,
      interviewEligibility,
      interventionMessage,
      internshipAccess
    ] = await Promise.all([
      regulationEngine.checkPracticeModeEligibility(req.user.userId, 'timed'),
      regulationEngine.checkPracticeModeEligibility(req.user.userId, 'interview'),
      regulationEngine.generateInterventionMessage(req.user.userId, 'dashboard'),
      regulationEngine.checkFeatureAccess(req.user.userId, 'internship_applications')
    ]);

    res.json({
      success: true,
      regulation: {
        timedPractice: {
          available: timedEligibility.allowed,
          reason: timedEligibility.reason,
          message: timedEligibility.message
        },
        interviewSimulation: {
          available: interviewEligibility.allowed,
          reason: interviewEligibility.reason,
          message: interviewEligibility.message
        },
        internshipApplications: {
          available: internshipAccess.allowed,
          reason: internshipAccess.reason,
          message: internshipAccess.message
        },
        intervention: interventionMessage,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Regulation dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch regulation dashboard'
    });
  }
});

export default router;
