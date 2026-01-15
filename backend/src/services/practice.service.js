import Skill from '../models/Skill.model.js';
import User from '../models/User.model.js';
import Activity from '../models/Activity.model.js';
import aiContextSyncService from './aiContextSync.service.js';

/**
 * Centralized Practice Service
 * Handles all practice result processing and skill updates
 * 
 * DUAL STORAGE: Updates both Skill collection AND AI context
 */

/**
 * Calculate performance level from score
 * @param {number} score - Score as percentage (0-100)
 * @returns {'excellent' | 'good' | 'average' | 'poor'}
 */
const calculatePerformance = (score) => {
  if (score >= 85) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 50) return 'average';
  return 'poor';
};

/**
 * Calculate skill improvements based on performance
 * @param {'excellent' | 'good' | 'average' | 'poor'} performance
 * @returns {Object} - Improvements for each dimension
 */
const calculateImprovements = (performance) => {
  const improvements = { mastery: 0, stability: 0, confidence: 0, retention: 0 };
  
  switch (performance) {
    case 'excellent':
      improvements.mastery = Math.random() * 5 + 3;      // 3-8%
      improvements.stability = Math.random() * 4 + 2;    // 2-6%
      improvements.confidence = Math.random() * 6 + 4;   // 4-10%
      improvements.retention = Math.random() * 4 + 2;    // 2-6%
      break;
    case 'good':
      improvements.mastery = Math.random() * 3 + 2;      // 2-5%
      improvements.stability = Math.random() * 3 + 1;    // 1-4%
      improvements.confidence = Math.random() * 4 + 2;   // 2-6%
      improvements.retention = Math.random() * 3 + 1;    // 1-4%
      break;
    case 'average':
      improvements.mastery = Math.random() * 2 + 1;      // 1-3%
      improvements.stability = Math.random() * 2;        // 0-2%
      improvements.confidence = Math.random() * 2 + 1;   // 1-3%
      improvements.retention = Math.random() * 2;        // 0-2%
      break;
    case 'poor':
      improvements.mastery = Math.random() * 1;          // 0-1%
      improvements.stability = -Math.random() * 2;       // -2-0%
      improvements.confidence = -Math.random() * 3;      // -3-0%
      improvements.retention = Math.random() * 1;        // 0-1%
      break;
  }
  
  return improvements;
};

/**
 * Generate AI feedback based on practice results
 */
const generateAIFeedback = (skill, previousValues, improvements, performance, correctCount, totalCount) => {
  const observations = [];
  const advice = [];
  
  // Mastery feedback
  if (skill.mastery >= 70) {
    observations.push(`Your ${skill.name} mastery is now in the strong range at ${Math.round(skill.mastery)}%.`);
  } else if (skill.mastery >= 50) {
    observations.push(`Your ${skill.name} mastery is developing well at ${Math.round(skill.mastery)}%.`);
    advice.push('Continue consistent practice to reach mastery.');
  } else {
    observations.push(`Your ${skill.name} needs more focused practice. Currently at ${Math.round(skill.mastery)}%.`);
    advice.push('Try breaking down complex concepts into smaller chunks.');
  }
  
  // Confidence feedback
  if (skill.confidence < skill.mastery - 15) {
    observations.push(`Your confidence (${Math.round(skill.confidence)}%) lags behind your mastery. This suggests hesitation under pressure.`);
    advice.push('Practice with timed challenges to build confidence.');
  } else if (skill.confidence > skill.mastery) {
    observations.push(`Great confidence levels! You believe in your ${skill.name} abilities.`);
  }
  
  // Performance-based feedback
  if (performance === 'excellent') {
    observations.push('Excellent performance! Your practice session was highly effective.');
  } else if (performance === 'poor') {
    observations.push('This session was challenging. Consider reviewing fundamentals.');
    advice.push('Take a short break and try easier exercises first.');
  }
  
  // Score-based feedback
  const scorePercent = Math.round((correctCount / totalCount) * 100);
  
  return {
    observation: observations.join(' '),
    impact: `Your ${skill.name} improved by ${Math.round(improvements.mastery + improvements.confidence)}% overall this session.`,
    advice: advice.length > 0 ? advice.join(' ') : 'Keep up the great work!',
    summary: `You scored ${scorePercent}% (${correctCount}/${totalCount} correct).`,
    strengths: performance === 'excellent' || performance === 'good' 
      ? ['Strong problem-solving', 'Good understanding of concepts']
      : [],
    improvements: performance === 'poor' || performance === 'average'
      ? ['Review fundamentals', 'Practice more regularly']
      : [],
    motivation: performance === 'excellent' ? 'Outstanding work! Keep this momentum going!' :
                 performance === 'good' ? 'Good progress! You\'re on the right track.' :
                 performance === 'average' ? 'Solid effort! With more practice, you\'ll improve.' :
                 'Don\'t give up! Every practice session makes you stronger.',
    nextSteps: skill.mastery < 50 
      ? 'Focus on fundamentals with easier challenges.' 
      : skill.mastery < 75 
        ? 'Try medium-difficulty problems to push your limits.'
        : 'Challenge yourself with advanced topics and edge cases.'
  };
};

/**
 * Process practice result and update skill metrics
 * @param {string} userId - User ID
 * @param {string} skillName - Name of the skill
 * @param {Object} result - Practice result data
 * @param {number} result.correctCount - Number of correct answers
 * @param {number} result.totalCount - Total number of challenges
 * @param {number} result.duration - Duration in minutes
 * @param {string} result.mode - Practice mode (coding/quiz)
 * @returns {Promise<Object>} - Updated skill with improvements and feedback
 */
export const processPracticeResult = async (userId, skillName, result) => {
  const { correctCount, totalCount, duration, mode } = result;
  
  // Find or create skill
  let skill = await Skill.findOne({ userId, name: skillName });
  
  if (!skill) {
    // Create new skill if it doesn't exist
    skill = await Skill.create({
      userId,
      name: skillName,
      category: 'other', // Could be enhanced to detect category
      mastery: 0,
      stability: 0,
      confidence: 0,
      retention: 0
    });
  }
  
  // Calculate score percentage
  const scorePercent = (correctCount / totalCount) * 100;
  
  // Determine performance level
  const performance = calculatePerformance(scorePercent);
  
  // Calculate improvements
  const improvements = calculateImprovements(performance);
  
  // Store previous values for comparison
  const previousValues = {
    mastery: skill.mastery,
    stability: skill.stability,
    confidence: skill.confidence,
    retention: skill.retention
  };
  
  // Apply improvements with caps
  skill.mastery = Math.min(100, Math.max(0, skill.mastery + improvements.mastery));
  skill.stability = Math.min(100, Math.max(0, skill.stability + improvements.stability));
  skill.confidence = Math.min(100, Math.max(0, skill.confidence + improvements.confidence));
  skill.retention = Math.min(100, Math.max(0, skill.retention + improvements.retention));
  
  // Round values to 1 decimal place
  skill.mastery = Math.round(skill.mastery * 10) / 10;
  skill.stability = Math.round(skill.stability * 10) / 10;
  skill.confidence = Math.round(skill.confidence * 10) / 10;
  skill.retention = Math.round(skill.retention * 10) / 10;
  
  // Add to practice history - CRITICAL: This ensures history is populated
  const actualImprovements = {
    mastery: Math.round((skill.mastery - previousValues.mastery) * 10) / 10,
    stability: Math.round((skill.stability - previousValues.stability) * 10) / 10,
    confidence: Math.round((skill.confidence - previousValues.confidence) * 10) / 10,
    retention: Math.round((skill.retention - previousValues.retention) * 10) / 10
  };
  
  skill.practiceHistory.push({
    date: new Date(),
    duration,
    scoreImprovement: actualImprovements,
    activityType: mode === 'coding' ? 'challenge' : 'quiz'
  });
  
  // Update lastPracticed timestamp
  skill.lastPracticed = new Date();
  
  // Save skill (status is auto-calculated in pre-save hook)
  await skill.save();
  
  // Update user's total learning hours
  await User.findByIdAndUpdate(userId, {
    $inc: { totalLearningHours: duration / 60 }
  });
  
  // Log activity
  await Activity.create({
    userId,
    type: 'practice',
    action: `Completed ${mode} practice for ${skill.name}`,
    details: {
      skillName: skill.name,
      previousValue: Math.round((previousValues.mastery + previousValues.confidence) / 2),
      newValue: Math.round((skill.mastery + skill.confidence) / 2),
      improvement: Math.round((actualImprovements.mastery + actualImprovements.confidence) / 2),
      score: scorePercent,
      correctCount,
      totalCount
    },
    impact: `+${actualImprovements.mastery.toFixed(1)}% mastery, +${actualImprovements.confidence.toFixed(1)}% confidence`
  });
  
  // Generate AI feedback
  const aiFeedback = generateAIFeedback(skill, previousValues, actualImprovements, performance, correctCount, totalCount);
  
  // DUAL STORAGE: Sync to AI Context (async, non-blocking)
  aiContextSyncService.syncPractice(userId).catch(err => {
    console.error('Failed to sync practice to AI context:', err);
    // Don't throw - this is secondary storage
  });
  
  // Also sync skills and readiness
  aiContextSyncService.syncSkills(userId).catch(err => {
    console.error('Failed to sync skills to AI context:', err);
  });
  aiContextSyncService.syncReadiness(userId).catch(err => {
    console.error('Failed to sync readiness to AI context:', err);
  });
  
  // Return complete result
  return {
    skill: {
      _id: skill._id,
      name: skill.name,
      mastery: skill.mastery,
      confidence: skill.confidence,
      retention: skill.retention,
      stability: skill.stability,
      status: skill.status,
      lastPracticed: skill.lastPracticed,
      practiceHistory: skill.practiceHistory
    },
    improvements: actualImprovements,
    performance: {
      score: Math.round(scorePercent),
      correct: correctCount,
      total: totalCount,
      duration,
      performance
    },
    aiFeedback
  };
};

export default {
  processPracticeResult
};
