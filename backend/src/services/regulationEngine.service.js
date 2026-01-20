/**
 * REGULATION ENGINE
 * 
 * The invisible intelligence layer that makes decisions based on both twins.
 * Users never see this directly — they only experience smarter constraints.
 * 
 * Philosophy:
 * - Skill Twin tells us WHAT they know
 * - Cognitive Twin tells us HOW they think
 * - Regulation Engine decides WHAT HAPPENS NEXT
 */

import Skill from '../models/Skill.model.js';
import User from '../models/User.model.js';

/**
 * Practice Mode Eligibility
 * Decides if a user can access timed/pressure practice modes
 */
export const checkPracticeModeEligibility = async (userId, mode, skillName = null) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { allowed: false, reason: 'User not found' };
    }

    // Get cognitive metrics
    const cognitiveMetrics = user.cognitiveMetrics || {};
    
    // Get skill if specified
    let skill = null;
    if (skillName) {
      skill = await Skill.findOne({ userId, name: skillName });
    }

    // REGULATION RULES FOR TIMED/PRESSURE MODE
    if (mode === 'timed' || mode === 'pressure') {
      
      // Rule 1: Check if user has panic/rushing pattern
      const hasRushingPattern = cognitiveMetrics.executionDiscipline < 50; // Low discipline = rushing
      const hasPanicPattern = cognitiveMetrics.problemSolvingStability < 40; // Low stability = panic
      
      if (hasRushingPattern || hasPanicPattern) {
        return {
          allowed: false,
          reason: 'pressure_detected',
          message: 'Your cognitive twin noticed pressure impacts your performance. Let\'s build confidence with untimed practice first.',
          requirements: {
            untimedSessions: 3,
            currentConfidence: skill ? skill.confidence : 0,
            targetConfidence: 60
          },
          actionable: 'Complete 3 untimed practice sessions to unlock timed mode.',
          robotMessage: 'I\'ve noticed you tend to rush under time pressure. This hurts your long-term retention. Let\'s practice without timers for now — you\'ll thank me later! 🎯'
        };
      }

      // Rule 2: Check skill-specific confidence
      if (skill && skill.confidence < 60) {
        return {
          allowed: false,
          reason: 'low_confidence',
          message: `Your ${skillName} confidence is at ${Math.round(skill.confidence)}%. Build confidence with untimed practice first.`,
          requirements: {
            currentConfidence: skill.confidence,
            targetConfidence: 60,
            estimatedSessions: Math.ceil((60 - skill.confidence) / 5) // ~5% gain per session
          },
          actionable: `Practice ${skillName} without time limits to build confidence.`,
          robotMessage: `Your ${skillName} knowledge is good, but I can tell you're not confident yet. Let me guide you through some relaxed practice first. No rush! 💪`
        };
      }

      // Rule 3: Check overall readiness
      const readinessScore = user.readinessScore || 0;
      if (readinessScore < 50) {
        return {
          allowed: false,
          reason: 'overall_readiness_low',
          message: 'Your overall readiness is below 50%. Focus on building fundamentals before attempting pressure challenges.',
          requirements: {
            currentReadiness: readinessScore,
            targetReadiness: 50
          },
          actionable: 'Practice your weak skills to improve overall readiness.',
          robotMessage: 'Hey, I know timed challenges look exciting, but let\'s build a solid foundation first. Trust the process! 🚀'
        };
      }
    }

    // REGULATION RULES FOR INTERVIEW SIMULATIONS
    if (mode === 'interview') {
      const strongSkills = await Skill.countDocuments({ userId, status: 'strong' });
      
      if (strongSkills < 3) {
        return {
          allowed: false,
          reason: 'insufficient_strong_skills',
          message: 'Interview simulations require at least 3 strong skills. Keep practicing!',
          requirements: {
            currentStrong: strongSkills,
            targetStrong: 3
          },
          actionable: 'Get 3 skills to "strong" status first.',
          robotMessage: 'Interview simulations are tough! Let\'s get you 3 strong skills first. You\'re building a solid skillset — be patient! 🎓'
        };
      }

      if (user.readinessScore < 70) {
        return {
          allowed: false,
          reason: 'readiness_too_low',
          message: 'Interview readiness requires 70%+ overall score. Current: ' + Math.round(user.readinessScore) + '%',
          requirements: {
            currentReadiness: user.readinessScore,
            targetReadiness: 70
          },
          actionable: 'Improve weak skills to boost readiness score.',
          robotMessage: `You're at ${Math.round(user.readinessScore)}% readiness. Let's get you to 70% before facing interview pressure. Almost there! 💼`
        };
      }
    }

    // All checks passed
    return {
      allowed: true,
      message: 'You\'re ready for this challenge!',
      robotMessage: 'Great! Your skills and cognitive patterns show you\'re ready. Let\'s do this! 🔥'
    };

  } catch (error) {
    console.error('Regulation Engine error:', error);
    return {
      allowed: true, // Fail open to not block users on errors
      reason: 'error',
      message: 'Unable to verify eligibility. Proceeding with caution.'
    };
  }
};

/**
 * Roadmap Progression Gates
 * Decides if user can move to next week or if prerequisites are needed
 */
export const checkRoadmapProgression = async (userId, targetWeekNumber) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { allowed: false, reason: 'User not found' };
    }

    // Get user's roadmap (would need to fetch from Roadmap collection)
    // For now, we'll check skill-based prerequisites

    const skills = await Skill.find({ userId });
    const avgMastery = skills.length > 0 
      ? skills.reduce((sum, s) => sum + s.mastery, 0) / skills.length 
      : 0;

    // Rule 1: Must have at least 50% average mastery to progress
    if (avgMastery < 50 && targetWeekNumber > 2) {
      return {
        allowed: false,
        reason: 'fundamentals_incomplete',
        message: 'Your average skill mastery is below 50%. Strengthen fundamentals before progressing.',
        requirements: {
          currentMastery: avgMastery,
          targetMastery: 50,
          weakSkills: skills.filter(s => s.mastery < 50).map(s => s.name)
        },
        actionable: 'Practice weak skills to improve average mastery.',
        robotMessage: 'Hold on! I see some gaps in your foundation. Let\'s fill those before moving forward — it\'ll make the next topics easier! 📚'
      };
    }

    // Rule 2: Check for unstable skills
    const unstableSkills = skills.filter(s => s.stability < 40 && s.mastery > 30);
    if (unstableSkills.length > 2) {
      return {
        allowed: false,
        reason: 'stability_issues',
        message: `You have ${unstableSkills.length} skills with unstable performance. Practice for consistency.`,
        requirements: {
          unstableCount: unstableSkills.length,
          unstableSkills: unstableSkills.map(s => s.name)
        },
        actionable: 'Complete practice sessions to improve stability.',
        robotMessage: `I'm detecting inconsistent performance in ${unstableSkills.length} skills. Let's stabilize these before adding more complexity! 🎯`
      };
    }

    // Rule 3: Check cognitive readiness for advanced topics
    const cognitiveMetrics = user.cognitiveMetrics || {};
    if (targetWeekNumber > 4 && cognitiveMetrics.planningMaturity < 50) {
      return {
        allowed: false,
        reason: 'cognitive_maturity_needed',
        message: 'Advanced topics require stronger planning skills. Complete some Cognitive Lab sessions.',
        requirements: {
          currentPlanning: cognitiveMetrics.planningMaturity || 0,
          targetPlanning: 50
        },
        actionable: 'Visit Cognitive Lab to improve planning and problem-solving skills.',
        robotMessage: 'Your coding skills are good, but your problem-solving approach needs work for advanced topics. Let\'s refine your thinking process first! 🧠'
      };
    }

    return {
      allowed: true,
      message: 'You\'re ready to progress!',
      robotMessage: 'Excellent progress! Your skills and consistency show you\'re ready for the next challenge! 🚀'
    };

  } catch (error) {
    console.error('Roadmap progression check error:', error);
    return { allowed: true, reason: 'error' };
  }
};

/**
 * Difficulty Adaptation
 * Decides what difficulty level to serve based on recent performance
 */
export const adaptDifficulty = async (userId, skillName, currentDifficulty = 'medium') => {
  try {
    const skill = await Skill.findOne({ userId, name: skillName });
    if (!skill) {
      return { difficulty: 'easy', reason: 'No skill history, starting easy' };
    }

    const user = await User.findById(userId);
    const cognitiveMetrics = user?.cognitiveMetrics || {};

    // Get recent practice history (last 3 sessions)
    const recentSessions = skill.practiceHistory.slice(-3);
    
    if (recentSessions.length === 0) {
      return { 
        difficulty: 'easy', 
        reason: 'first_session',
        message: 'Starting with fundamentals',
        robotMessage: 'Let\'s start with the basics and build up from there! 📖'
      };
    }

    // Calculate recent performance trend
    const recentImprovements = recentSessions.map(s => s.scoreImprovement.mastery);
    const avgImprovement = recentImprovements.reduce((a, b) => a + b, 0) / recentImprovements.length;

    // Rule 1: Reduce difficulty if struggling (3 negative sessions)
    const negativeCount = recentImprovements.filter(imp => imp < 0).length;
    if (negativeCount >= 2) {
      return {
        difficulty: 'easy',
        reason: 'struggling_detected',
        message: 'I\'ve adjusted difficulty to help you build confidence.',
        robotMessage: 'Hey, I noticed you\'re struggling a bit. Let\'s take a step back and reinforce the fundamentals. No shame in this — it\'s how real learning works! 💪'
      };
    }

    // Rule 2: Reduce difficulty if panic/stress detected
    if (cognitiveMetrics.problemSolvingStability < 40 && currentDifficulty !== 'easy') {
      return {
        difficulty: currentDifficulty === 'hard' ? 'medium' : 'easy',
        reason: 'stress_reduction',
        message: 'Reducing complexity to help you think clearly.',
        robotMessage: 'I can sense some stress in your recent sessions. Let\'s ease up on the complexity so you can focus on learning, not surviving! 🧘'
      };
    }

    // Rule 3: Increase difficulty if excelling
    if (avgImprovement > 3 && skill.mastery > 70) {
      return {
        difficulty: currentDifficulty === 'easy' ? 'medium' : 'hard',
        reason: 'ready_for_challenge',
        message: 'You\'re doing great! Time for tougher challenges.',
        robotMessage: `Impressive work on ${skillName}! You're ready for more advanced challenges. Let's push your limits! 🔥`
      };
    }

    // Rule 4: Add warm-up if not practiced recently
    const daysSincePractice = skill.lastPracticed 
      ? Math.floor((Date.now() - new Date(skill.lastPracticed)) / (1000 * 60 * 60 * 24))
      : 999;

    if (daysSincePractice > 3) {
      return {
        difficulty: 'easy',
        reason: 'warm_up_needed',
        message: `It's been ${daysSincePractice} days since you practiced. Starting with a warm-up.`,
        warmUpRequired: true,
        robotMessage: `Welcome back! It's been ${daysSincePractice} days — let's do a quick warm-up to refresh your memory! 🏃`
      };
    }

    // Default: maintain current difficulty
    return {
      difficulty: currentDifficulty,
      reason: 'appropriate_level',
      message: 'Current difficulty matches your skill level.',
      robotMessage: 'This difficulty level is perfect for your current skill level. Keep going! 💯'
    };

  } catch (error) {
    console.error('Difficulty adaptation error:', error);
    return { difficulty: 'medium', reason: 'error' };
  }
};

/**
 * Feature Access Control
 * Central gatekeeper for all premium/advanced features
 */
export const checkFeatureAccess = async (userId, featureName) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { allowed: false, reason: 'User not found' };
    }

    const skills = await Skill.find({ userId });
    const strongSkills = skills.filter(s => s.status === 'strong').length;
    const readinessScore = user.readinessScore || 0;

    switch (featureName) {
      case 'internship_applications':
        if (strongSkills < 5) {
          return {
            allowed: false,
            reason: 'insufficient_skills',
            message: `You need 5 strong skills to apply for internships. Current: ${strongSkills}`,
            requirements: { currentStrong: strongSkills, targetStrong: 5 },
            robotMessage: `Internships are competitive! Let's get you 5 solid skills first. You're ${5 - strongSkills} skills away! 🎯`
          };
        }
        if (readinessScore < 70) {
          return {
            allowed: false,
            reason: 'readiness_low',
            message: `Internship applications require 70%+ readiness. Current: ${Math.round(readinessScore)}%`,
            requirements: { currentReadiness: readinessScore, targetReadiness: 70 },
            robotMessage: `You're at ${Math.round(readinessScore)}% readiness. Companies look for 70%+. Let's get you there! 💼`
          };
        }
        break;

      case 'advanced_simulations':
        if (readinessScore < 60) {
          return {
            allowed: false,
            reason: 'not_ready',
            message: 'Advanced simulations require 60%+ readiness.',
            requirements: { currentReadiness: readinessScore, targetReadiness: 60 },
            robotMessage: 'Advanced simulations are brutal! Let\'s get your readiness to 60% first. 🎮'
          };
        }
        break;

      case 'peer_comparison':
        const totalPracticeHours = user.totalLearningHours || 0;
        if (totalPracticeHours < 10) {
          return {
            allowed: false,
            reason: 'insufficient_data',
            message: 'Peer comparisons require at least 10 hours of practice data.',
            requirements: { currentHours: totalPracticeHours, targetHours: 10 },
            robotMessage: 'Not enough data yet! Get to 10 practice hours and I\'ll show you where you stand! 📊'
          };
        }
        break;

      case 'pressure_challenges':
        const avgConfidence = skills.length > 0
          ? skills.reduce((sum, s) => sum + s.confidence, 0) / skills.length
          : 0;
        if (avgConfidence < 50) {
          return {
            allowed: false,
            reason: 'confidence_too_low',
            message: 'Build confidence with regular practice before attempting pressure challenges.',
            requirements: { currentConfidence: avgConfidence, targetConfidence: 50 },
            robotMessage: 'Pressure challenges require solid confidence. Let\'s build that foundation first! 💪'
          };
        }
        break;

      default:
        // Unknown feature - allow by default
        return { allowed: true };
    }

    // All checks passed
    return {
      allowed: true,
      message: 'Access granted!',
      robotMessage: 'You\'ve earned this! Let\'s make it count! 🚀'
    };

  } catch (error) {
    console.error('Feature access check error:', error);
    return { allowed: true, reason: 'error' }; // Fail open
  }
};

/**
 * Smart Intervention Messages
 * Generates context-aware guidance messages based on both twins
 */
export const generateInterventionMessage = async (userId, context = 'general') => {
  try {
    const user = await User.findById(userId);
    const skills = await Skill.find({ userId });
    const cognitiveMetrics = user?.cognitiveMetrics || {};

    const weakSkills = skills.filter(s => s.status === 'weak');
    const decayingSkills = skills.filter(s => {
      if (!s.lastPracticed) return false;
      const daysSince = Math.floor((Date.now() - new Date(s.lastPracticed)) / (1000 * 60 * 60 * 24));
      return daysSince >= 7;
    });

    // Determine most urgent intervention
    if (decayingSkills.length >= 3) {
      return {
        priority: 'high',
        type: 'decay_warning',
        message: `${decayingSkills.length} of your skills are decaying. Practice them to prevent knowledge loss.`,
        action: 'Practice decaying skills',
        robotMessage: `Alert! 🚨 ${decayingSkills.length} skills are collecting dust. Let's refresh them before you forget what you learned!`,
        skills: decayingSkills.map(s => s.name)
      };
    }

    if (cognitiveMetrics.executionDiscipline < 40) {
      return {
        priority: 'medium',
        type: 'rushing_pattern',
        message: 'Your cognitive twin detected a rushing pattern. Slow down for better retention.',
        action: 'Complete slow-practice sessions',
        robotMessage: 'Hey, I\'ve noticed you\'re rushing through problems. Slow is smooth, smooth is fast. Let\'s practice mindful coding! 🧠'
      };
    }

    if (weakSkills.length >= 5) {
      return {
        priority: 'medium',
        type: 'too_many_skills',
        message: `You're tracking ${weakSkills.length} weak skills. Focus on mastering 2-3 at a time.`,
        action: 'Focus on top priority skills',
        robotMessage: `You're spreading yourself thin with ${weakSkills.length} weak skills. Let's master a few before adding more! 🎯`
      };
    }

    // Positive reinforcement if doing well
    const strongSkills = skills.filter(s => s.status === 'strong');
    if (strongSkills.length >= 3 && user.readinessScore >= 70) {
      return {
        priority: 'low',
        type: 'encouragement',
        message: 'Excellent progress! Your skills are solid and your readiness is high.',
        action: 'Consider attempting interview simulations',
        robotMessage: 'You\'re crushing it! 🔥 Your skills are interview-ready. Want to test yourself with a simulation?'
      };
    }

    return {
      priority: 'low',
      type: 'general',
      message: 'Keep practicing consistently for best results.',
      robotMessage: 'You\'re on the right track! Consistency is key. Keep up the great work! 💪'
    };

  } catch (error) {
    console.error('Intervention message error:', error);
    return {
      priority: 'low',
      type: 'error',
      message: 'Keep learning!',
      robotMessage: 'Keep up the great work! 🚀'
    };
  }
};

export default {
  checkPracticeModeEligibility,
  checkRoadmapProgression,
  adaptDifficulty,
  checkFeatureAccess,
  generateInterventionMessage
};
