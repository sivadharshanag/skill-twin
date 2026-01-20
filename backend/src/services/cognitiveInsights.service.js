import User from '../models/User.model.js';
import ThoughtAlignment from '../models/ThoughtAlignment.model.js';
import Skill from '../models/Skill.model.js';

/**
 * Cognitive Insights Service
 * Generates real-time, personalized insights based on cognitive metrics and practice patterns
 */

class CognitiveInsightsService {
  /**
   * Generate dynamic insights for a user based on their cognitive metrics
   * @param {string} userId - The user ID
   * @returns {Array} Array of insight objects
   */
  async generateInsights(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        return [];
      }

      const insights = [];
      const metrics = user.cognitiveMetrics || {};
      const now = new Date();

      // Get recent cognitive sessions (last 7 days)
      const recentSessions = await ThoughtAlignment.find({
        userId,
        submittedAt: { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) }
      }).sort({ submittedAt: -1 }).limit(10);

      // Get user skills for correlation analysis
      const skills = await Skill.find({ userId });

      // === INSIGHT 1: Time Pressure Handling ===
      if (metrics.pressureHandling !== undefined) {
        const pressureScore = metrics.pressureHandling;
        const executionDiscipline = metrics.executionDiscipline || 50;

        if (pressureScore < 40) {
          insights.push({
            id: 'pressure-low',
            message: `You tend to rush decisions under time pressure (${Math.round(pressureScore)}% handling rate). Consider pausing 5-10 seconds before finalizing choices to reduce errors by up to 30%.`,
            timestamp: this.getRelativeTime(now),
            type: 'warning',
            priority: 1,
            createdAt: now
          });
        } else if (pressureScore >= 40 && pressureScore < 60 && executionDiscipline < 50) {
          insights.push({
            id: 'pressure-moderate',
            message: `Under pressure, you maintain ${Math.round(pressureScore)}% accuracy but rush execution. Try the "5-second pause" technique before submitting to improve quality.`,
            timestamp: this.getRelativeTime(now),
            type: 'observation',
            priority: 2,
            createdAt: now
          });
        } else if (pressureScore >= 70) {
          insights.push({
            id: 'pressure-high',
            message: `Excellent pressure handling at ${Math.round(pressureScore)}%! You stay calm under deadlines. This is a key interview strength.`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 3,
            createdAt: now
          });
        }
      }

      // === INSIGHT 2: Thinking Clarity Trend ===
      if (metrics.thinkingClarity !== undefined && recentSessions.length >= 3) {
        const recentClarity = recentSessions.slice(0, 3).map(s => s.metrics?.thinkingClarity || 0);
        const avgRecentClarity = recentClarity.reduce((a, b) => a + b, 0) / recentClarity.length;
        const olderClarity = recentSessions.slice(3, 6).map(s => s.metrics?.thinkingClarity || 0);
        const avgOlderClarity = olderClarity.length > 0 ? olderClarity.reduce((a, b) => a + b, 0) / olderClarity.length : avgRecentClarity;

        const improvement = avgRecentClarity - avgOlderClarity;
        const improvementPercent = avgOlderClarity > 0 ? ((improvement / avgOlderClarity) * 100) : 0;

        if (improvementPercent > 10) {
          insights.push({
            id: 'clarity-improving',
            message: `Your planning clarity has improved ${Math.round(improvementPercent)}% this week (${Math.round(avgOlderClarity)}% → ${Math.round(avgRecentClarity)}%). Pattern recognition is strengthening!`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 1,
            createdAt: now
          });
        } else if (improvementPercent < -10) {
          insights.push({
            id: 'clarity-declining',
            message: `Thinking clarity dropped ${Math.round(Math.abs(improvementPercent))}% this week. You might be rushing or fatigued. Take breaks between sessions.`,
            timestamp: this.getRelativeTime(now),
            type: 'warning',
            priority: 1,
            createdAt: now
          });
        }
      }

      // === INSIGHT 3: Edge Case Thinking ===
      if (metrics.problemSolving !== undefined) {
        const problemSolvingScore = metrics.problemSolving;
        const problemSolvingStability = metrics.problemSolvingStability || 50;

        if (problemSolvingScore < 50 && problemSolvingStability < 40) {
          insights.push({
            id: 'edge-case-gap',
            message: `Detected a gap in edge-case thinking during problem-solving (${Math.round(problemSolvingScore)}% accuracy). Recommend practicing boundary conditions and null checks.`,
            timestamp: this.getRelativeTime(now),
            type: 'warning',
            priority: 2,
            createdAt: now
          });
        } else if (problemSolvingScore >= 70 && problemSolvingStability >= 60) {
          insights.push({
            id: 'edge-case-strong',
            message: `Strong edge-case awareness at ${Math.round(problemSolvingScore)}%! You consistently catch boundary errors. Interviewers will notice this.`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 2,
            createdAt: now
          });
        }
      }

      // === INSIGHT 4: Practice Consistency ===
      if (metrics.practiceConsistency !== undefined && recentSessions.length > 0) {
        const consistencyScore = metrics.practiceConsistency;
        const daysWithPractice = new Set(recentSessions.map(s => s.submittedAt.toDateString())).size;

        if (consistencyScore >= 70 && daysWithPractice >= 5) {
          const velocityIncrease = metrics.learningVelocity > 60 ? ' This correlates with your learning velocity increase!' : '';
          insights.push({
            id: 'consistency-high',
            message: `Strong consistency: ${daysWithPractice} practice days this week (${Math.round(consistencyScore)}% regularity).${velocityIncrease}`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 2,
            createdAt: now
          });
        } else if (consistencyScore < 40) {
          insights.push({
            id: 'consistency-low',
            message: `Consistency at ${Math.round(consistencyScore)}%. Try practicing 20 minutes daily instead of long sporadic sessions. Builds habits faster.`,
            timestamp: this.getRelativeTime(now),
            type: 'suggestion',
            priority: 2,
            createdAt: now
          });
        }
      }

      // === INSIGHT 5: Problem Decomposition ===
      if (metrics.thinkingClarity !== undefined && metrics.planningMaturity !== undefined) {
        const clarity = metrics.thinkingClarity;
        const planning = metrics.planningMaturity;

        if (clarity < 50 && planning < 50) {
          insights.push({
            id: 'decomposition-suggestion',
            message: `Try explaining your solution approach out loud before coding. This "rubber duck" technique could improve your problem decomposition by 15-20%.`,
            timestamp: this.getRelativeTime(now),
            type: 'suggestion',
            priority: 3,
            createdAt: now
          });
        } else if (clarity >= 70 && planning >= 70) {
          insights.push({
            id: 'decomposition-strong',
            message: `Excellent problem decomposition (${Math.round((clarity + planning) / 2)}% avg). You break down complex problems methodically. Keep this up!`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 3,
            createdAt: now
          });
        }
      }

      // === INSIGHT 6: Skill-Cognitive Correlation ===
      if (skills.length > 0 && metrics.learningVelocity !== undefined) {
        const strongSkills = skills.filter(s => s.status === 'strong').length;
        const weakSkills = skills.filter(s => s.status === 'weak').length;
        const velocity = metrics.learningVelocity;

        if (strongSkills >= 3 && velocity >= 60) {
          insights.push({
            id: 'skill-velocity-correlation',
            message: `${strongSkills} strong skills achieved with ${Math.round(velocity)}% learning velocity. Your cognitive patterns are optimized for skill acquisition!`,
            timestamp: this.getRelativeTime(now),
            type: 'success',
            priority: 2,
            createdAt: now
          });
        } else if (weakSkills > strongSkills && velocity < 40) {
          insights.push({
            id: 'skill-velocity-low',
            message: `${weakSkills} weak skills with ${Math.round(velocity)}% velocity. Focus on mastering 1-2 skills deeply before spreading thin. Depth beats breadth.`,
            timestamp: this.getRelativeTime(now),
            type: 'suggestion',
            priority: 2,
            createdAt: now
          });
        }
      }

      // === INSIGHT 7: Confidence-Performance Gap ===
      if (skills.length > 0) {
        const skillsWithLowConfidence = skills.filter(s => s.confidence < 50 && s.mastery >= 60);
        if (skillsWithLowConfidence.length > 0) {
          const skill = skillsWithLowConfidence[0];
          insights.push({
            id: 'confidence-gap',
            message: `Your ${skill.name} mastery (${Math.round(skill.mastery)}%) exceeds your confidence (${Math.round(skill.confidence)}%). You know more than you think! Practice under timed conditions to bridge this gap.`,
            timestamp: this.getRelativeTime(now),
            type: 'observation',
            priority: 2,
            createdAt: now
          });
        }
      }

      // === INSIGHT 8: Recent Session Performance ===
      if (recentSessions.length > 0) {
        const lastSession = recentSessions[0];
        const timeSinceSession = now - new Date(lastSession.submittedAt);
        const hoursSince = Math.floor(timeSinceSession / (1000 * 60 * 60));

        if (hoursSince < 3 && lastSession.metrics) {
          const sessionClarity = lastSession.metrics.thinkingClarity || 0;
          const sessionProblemSolving = lastSession.metrics.problemSolving || 0;

          if (sessionClarity >= 70 && sessionProblemSolving >= 70) {
            insights.push({
              id: 'recent-session-strong',
              message: `Great session ${hoursSince}h ago! ${Math.round(sessionClarity)}% clarity, ${Math.round(sessionProblemSolving)}% problem-solving. You're in the zone.`,
              timestamp: this.getRelativeTime(lastSession.submittedAt),
              type: 'success',
              priority: 1,
              createdAt: lastSession.submittedAt
            });
          } else if (sessionClarity < 40 || sessionProblemSolving < 40) {
            insights.push({
              id: 'recent-session-struggle',
              message: `Last session ${hoursSince}h ago showed struggle (${Math.round(Math.min(sessionClarity, sessionProblemSolving))}%). Take a break, then try an easier problem to rebuild confidence.`,
              timestamp: this.getRelativeTime(lastSession.submittedAt),
              type: 'warning',
              priority: 1,
              createdAt: lastSession.submittedAt
            });
          }
        }
      }

      // Sort by priority (lower number = higher priority) and recency
      insights.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return b.createdAt - a.createdAt;
      });

      // Return top 5-8 most relevant insights
      return insights.slice(0, 8);

    } catch (error) {
      console.error('Error generating cognitive insights:', error);
      return [];
    }
  }

  /**
   * Get relative time string (e.g., "2 hours ago", "1 day ago")
   */
  getRelativeTime(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (days === 1) return '1 day ago';
    if (days < 7) return `${days} days ago`;
    return `${Math.floor(days / 7)} week${days >= 14 ? 's' : ''} ago`;
  }
}

export default new CognitiveInsightsService();
