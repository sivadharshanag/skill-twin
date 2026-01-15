import UserAIContext from '../models/UserAIContext.model.js';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import Roadmap from '../models/Roadmap.model.js';
import Simulation from '../models/Simulation.model.js';

/**
 * AI Context Sync Service
 * 
 * PURPOSE:
 * Maintains the UserAIContext collection in sync with source data
 * 
 * DUAL STORAGE STRATEGY:
 * When any data changes (profile, skills, practice, etc.), this service:
 * 1. Updates the original collection (User, Skill, Activity, etc.) - for app
 * 2. Syncs to UserAIContext - for AI
 * 
 * WHEN TO CALL:
 * - After user profile update
 * - After skill practice
 * - After completing roadmap task
 * - After running simulation
 * - After connecting integration
 * - On login (full refresh if stale)
 * 
 * PERFORMANCE:
 * - Async (doesn't block main operations)
 * - Debounced (won't sync too frequently)
 * - Incremental (only syncs changed sections)
 */

class AIContextSyncService {
  
  /**
   * Full sync - Rebuild entire AI context from scratch
   * Use: On user login or when data is very stale
   */
  async fullSync(userId) {
    try {
      console.log(`🔄 Full AI context sync for user ${userId}`);
      
      // Fetch all data in parallel
      const [user, skills, activities, roadmap, simulations] = await Promise.all([
        User.findById(userId),
        Skill.find({ userId }),
        Activity.find({ userId }).sort({ createdAt: -1 }).limit(100),
        Roadmap.findOne({ userId }),
        Simulation.find({ userId }).sort({ createdAt: -1 }).limit(10)
      ]);

      if (!user) {
        throw new Error('User not found');
      }

      // Build complete AI context
      const aiContext = {
        userId,
        
        // Profile
        profile: this._buildProfileContext(user),
        
        // Skills
        skills: this._buildSkillsContext(skills),
        
        // Practice patterns
        practice: this._buildPracticeContext(activities, skills),
        
        // Learning velocity
        velocity: this._buildVelocityContext(skills, activities),
        
        // Readiness
        readiness: this._buildReadinessContext(user, skills),
        
        // Integrations
        integrations: this._buildIntegrationsContext(user),
        
        // Roadmap
        roadmap: this._buildRoadmapContext(roadmap),
        
        // Simulations
        simulations: this._buildSimulationsContext(simulations),
        
        // Behavior
        behavior: this._buildBehaviorContext(activities, skills),
        
        // AI interactions
        aiInteractions: {
          totalQuestions: 0,
          commonTopics: [],
          recentQuestions: []
        },
        
        lastUpdated: new Date(),
        
        syncStatus: {
          profile: { synced: true, lastSync: new Date() },
          skills: { synced: true, lastSync: new Date() },
          activities: { synced: true, lastSync: new Date() },
          roadmap: { synced: true, lastSync: new Date() },
          simulations: { synced: true, lastSync: new Date() },
          integrations: { synced: true, lastSync: new Date() }
        }
      };

      // Upsert (update or insert)
      await UserAIContext.findOneAndUpdate(
        { userId },
        aiContext,
        { upsert: true, new: true }
      );

      console.log(`✅ Full AI context sync complete for user ${userId}`);
      return aiContext;

    } catch (error) {
      console.error('❌ Error in full AI context sync:', error);
      throw error;
    }
  }

  /**
   * Partial sync - Update specific section
   * Use: After specific data changes (faster than full sync)
   */
  async syncProfile(userId) {
    const user = await User.findById(userId);
    if (!user) return;

    const profileContext = this._buildProfileContext(user);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        profile: profileContext,
        'syncStatus.profile': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Profile synced to AI context for user ${userId}`);
  }

  async syncSkills(userId) {
    const skills = await Skill.find({ userId });
    const skillsContext = this._buildSkillsContext(skills);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        skills: skillsContext,
        'syncStatus.skills': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Skills synced to AI context for user ${userId}`);
  }

  async syncPractice(userId) {
    const [activities, skills] = await Promise.all([
      Activity.find({ userId }).sort({ createdAt: -1 }).limit(100),
      Skill.find({ userId })
    ]);
    
    const practiceContext = this._buildPracticeContext(activities, skills);
    const velocityContext = this._buildVelocityContext(skills, activities);
    const behaviorContext = this._buildBehaviorContext(activities, skills);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        practice: practiceContext,
        velocity: velocityContext,
        behavior: behaviorContext,
        'syncStatus.activities': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Practice synced to AI context for user ${userId}`);
  }

  async syncReadiness(userId) {
    const [user, skills] = await Promise.all([
      User.findById(userId),
      Skill.find({ userId })
    ]);
    
    const readinessContext = this._buildReadinessContext(user, skills);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        readiness: readinessContext,
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Readiness synced to AI context for user ${userId}`);
  }

  async syncIntegrations(userId) {
    const user = await User.findById(userId);
    if (!user) return;

    const integrationsContext = this._buildIntegrationsContext(user);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        integrations: integrationsContext,
        'syncStatus.integrations': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Integrations synced to AI context for user ${userId}`);
  }

  async syncRoadmap(userId) {
    const roadmap = await Roadmap.findOne({ userId });
    const roadmapContext = this._buildRoadmapContext(roadmap);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        roadmap: roadmapContext,
        'syncStatus.roadmap': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Roadmap synced to AI context for user ${userId}`);
  }

  async syncSimulations(userId) {
    const simulations = await Simulation.find({ userId }).sort({ createdAt: -1 }).limit(10);
    const simulationsContext = this._buildSimulationsContext(simulations);
    
    await UserAIContext.findOneAndUpdate(
      { userId },
      { 
        simulations: simulationsContext,
        'syncStatus.simulations': { synced: true, lastSync: new Date() },
        lastUpdated: new Date()
      },
      { upsert: true }
    );

    console.log(`✅ Simulations synced to AI context for user ${userId}`);
  }

  /**
   * Record AI interaction for better context continuity
   */
  async recordAIQuestion(userId, question, context) {
    await UserAIContext.findOneAndUpdate(
      { userId },
      {
        $inc: { 'aiInteractions.totalQuestions': 1 },
        $set: { 'aiInteractions.lastQuestionDate': new Date() },
        $push: {
          'aiInteractions.recentQuestions': {
            $each: [{ question, timestamp: new Date(), context }],
            $slice: -10 // Keep only last 10 questions
          }
        }
      },
      { upsert: true }
    );
  }

  // ===== PRIVATE HELPER METHODS =====

  _buildProfileContext(user) {
    return {
      name: user.name,
      email: user.email,
      targetRole: user.onboarding?.targetRole || 'Not set',
      experienceLevel: user.onboarding?.experienceLevel || 'beginner',
      yearsOfExperience: user.yearsOfExperience || 0,
      location: user.location || '',
      bio: user.bio || '',
      hoursPerDay: user.onboarding?.hoursPerDay || 2,
      targetTimeline: user.onboarding?.targetTimeline || '3months',
      learningStyle: user.onboarding?.learningStyle || 'mixed',
      focusArea: user.onboarding?.focusArea || 'all',
      availableDays: user.onboarding?.availableDays || [],
      goalTrackSkills: user.learningTracks?.goalTrack?.skills || [],
      personalTrackSkills: user.learningTracks?.personalTrack?.skills || []
    };
  }

  _buildSkillsContext(skills) {
    const strong = skills.filter(s => s.mastery >= 70);
    const developing = skills.filter(s => s.mastery >= 40 && s.mastery < 70);
    const weak = skills.filter(s => s.mastery < 40);

    // Group by category
    const byCategory = {};
    skills.forEach(skill => {
      const cat = skill.category || 'Other';
      if (!byCategory[cat]) {
        byCategory[cat] = { category: cat, count: 0, avgMastery: 0, skills: [] };
      }
      byCategory[cat].count++;
      byCategory[cat].skills.push(skill.name);
    });

    // Calculate average mastery per category
    Object.keys(byCategory).forEach(cat => {
      const categorySkills = skills.filter(s => (s.category || 'Other') === cat);
      byCategory[cat].avgMastery = Math.round(
        categorySkills.reduce((sum, s) => sum + s.mastery, 0) / categorySkills.length
      );
    });

    return {
      total: skills.length,
      strong: strong.length,
      developing: developing.length,
      weak: weak.length,
      
      list: skills.map(s => ({
        name: s.name,
        category: s.category || 'Other',
        mastery: s.mastery,
        stability: s.stability,
        confidence: s.confidence,
        retention: s.retention,
        status: s.status,
        lastPracticed: s.lastPracticedAt,
        practiceCount: (s.practiceHistory || []).length,
        daysSinceLastPractice: this._calculateDaysSince(s.lastPracticedAt)
      })),
      
      byCategory: Object.values(byCategory),
      
      topSkills: skills
        .sort((a, b) => b.mastery - a.mastery)
        .slice(0, 3)
        .map(s => s.name),
      
      weakestSkills: skills
        .sort((a, b) => a.mastery - b.mastery)
        .slice(0, 3)
        .map(s => s.name)
    };
  }

  _buildPracticeContext(activities, skills) {
    const totalMinutes = activities.reduce((sum, a) => sum + (a.duration || 30), 0);
    const streak = this._calculateStreak(activities);
    
    // Last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentActivities = activities.filter(a => new Date(a.createdAt) >= thirtyDaysAgo);

    // Time distribution
    let codingMinutes = 0;
    let learningMinutes = 0;
    let quizMinutes = 0;
    
    activities.forEach(a => {
      const duration = a.duration || 30;
      if (a.type?.includes('Practice') || a.type?.includes('Coding')) {
        codingMinutes += duration;
      } else if (a.type?.includes('Learning') || a.type?.includes('Course')) {
        learningMinutes += duration;
      } else if (a.type?.includes('Quiz') || a.type?.includes('Assessment')) {
        quizMinutes += duration;
      }
    });

    // Performance analysis
    const performances = activities
      .filter(a => a.performance)
      .map(a => a.performance);
    
    const avgPerformance = this._calculateAveragePerformance(performances);

    // Last practice
    const lastActivity = activities[0];

    return {
      totalSessions: activities.length,
      totalMinutes,
      currentStreak: streak.current,
      longestStreak: streak.longest,
      averageSessionDuration: activities.length > 0 
        ? Math.round(totalMinutes / activities.length) 
        : 0,
      
      recentSessions: recentActivities.length,
      recentMinutes: recentActivities.reduce((sum, a) => sum + (a.duration || 30), 0),
      
      averagePerformance: avgPerformance,
      improvementRate: this._calculateImprovementRate(activities, skills),
      
      codingMinutes,
      learningMinutes,
      quizMinutes,
      
      lastPracticeDate: lastActivity?.createdAt,
      lastPracticeSkill: lastActivity?.skillId?.name || 'Unknown',
      lastPracticePerformance: lastActivity?.performance || 'unknown'
    };
  }

  _buildVelocityContext(skills, activities) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const improved7Days = skills.filter(skill => {
      const history = skill.practiceHistory || [];
      return history.some(p => new Date(p.date) >= sevenDaysAgo && p.masteryGain > 0);
    }).length;

    const improved30Days = skills.filter(skill => {
      const history = skill.practiceHistory || [];
      return history.some(p => new Date(p.date) >= thirtyDaysAgo && p.masteryGain > 0);
    }).length;

    // Calculate weekly mastery gain
    const avgMasteryGain = improved7Days > 0 
      ? Math.round((improved7Days / skills.length) * 100) 
      : 0;

    // Determine learning pace
    let learningPace = 'slow';
    if (improved30Days > skills.length * 0.6) learningPace = 'fast';
    else if (improved30Days > skills.length * 0.3) learningPace = 'moderate';

    return {
      skillsImprovedLast7Days: improved7Days,
      skillsImprovedLast30Days: improved30Days,
      avgMasteryGainPerWeek: avgMasteryGain,
      learningPace
    };
  }

  _buildReadinessContext(user, skills) {
    let score = 0;
    if (skills.length > 0) {
      const totalScore = skills.reduce((sum, skill) => {
        return sum + (skill.mastery * 0.4 + skill.stability * 0.3 + skill.confidence * 0.2 + skill.retention * 0.1);
      }, 0);
      score = Math.round(totalScore / skills.length);
    }

    let riskLevel = 'high';
    if (score >= 70) riskLevel = 'low';
    else if (score >= 50) riskLevel = 'medium';

    // Target progress
    let daysRemaining = null;
    let onTrack = false;
    if (user.onboarding?.targetDate) {
      const targetDate = new Date(user.onboarding.targetDate);
      daysRemaining = Math.ceil((targetDate - new Date()) / (1000 * 60 * 60 * 24));
      onTrack = score >= 60 || daysRemaining > 30;
    }

    return {
      score,
      riskLevel,
      interviewReady: score >= 75,
      targetDate: user.onboarding?.targetDate,
      daysRemaining,
      onTrack,
      missingSkills: [], // TODO: Compare with target role requirements
      weakAreas: skills
        .filter(s => s.mastery < 50)
        .map(s => s.category)
        .filter((v, i, a) => a.indexOf(v) === i) // Unique
    };
  }

  _buildIntegrationsContext(user) {
    return {
      github: {
        connected: user.githubVerified || false,
        username: user.githubUsername || '',
        totalRepos: user.githubStats?.repos || 0,
        totalCommits: user.githubStats?.contributions || 0,
        topLanguages: user.githubAnalysis?.topLanguages?.map(l => l.language) || [],
        currentStreak: user.githubAnalysis?.currentStreak || 0,
        contributionsLast30Days: user.githubAnalysis?.recentActivity?.contributionsLast30Days || 0
      },
      leetcode: {
        connected: user.leetcodeVerified || false,
        username: user.leetcodeUsername || '',
        totalSolved: user.leetcodeStats?.totalSolved || 0,
        easySolved: user.leetcodeStats?.easySolved || 0,
        mediumSolved: user.leetcodeStats?.mediumSolved || 0,
        hardSolved: user.leetcodeStats?.hardSolved || 0,
        currentStreak: user.leetcodeStats?.currentStreak || 0,
        ranking: user.leetcodeStats?.ranking || 0
      }
    };
  }

  _buildRoadmapContext(roadmap) {
    if (!roadmap) {
      return {
        exists: false,
        currentWeek: 0,
        totalWeeks: 0,
        completedWeeks: 0,
        completedTasks: 0,
        totalTasks: 0,
        progressPercentage: 0,
        currentFocus: '',
        upcomingMilestones: []
      };
    }

    const completedWeeks = roadmap.weeks.filter(w => w.progress === 100).length;
    const totalTasks = roadmap.weeks.reduce((sum, w) => sum + w.tasks.length, 0);
    const completedTasks = roadmap.weeks.reduce((sum, w) => 
      sum + w.tasks.filter(t => t.completed).length, 0);

    return {
      exists: true,
      currentWeek: roadmap.currentWeek || 1,
      totalWeeks: roadmap.weeks.length,
      completedWeeks,
      completedTasks,
      totalTasks,
      progressPercentage: Math.round((completedTasks / totalTasks) * 100),
      currentFocus: roadmap.weeks[roadmap.currentWeek - 1]?.focus || '',
      upcomingMilestones: roadmap.weeks
        .slice(roadmap.currentWeek - 1, roadmap.currentWeek + 2)
        .map(w => w.title)
    };
  }

  _buildSimulationsContext(simulations) {
    if (simulations.length === 0) {
      return {
        totalRun: 0,
        lastRunDate: null,
        lastSuccessRate: 0,
        averageSuccessRate: 0,
        commonFailures: [],
        improvementAreas: []
      };
    }

    const avgSuccess = Math.round(
      simulations.reduce((sum, s) => sum + (s.prediction?.successRate || 0), 0) / simulations.length
    );

    // Collect failure areas
    const failures = {};
    simulations.forEach(s => {
      (s.prediction?.failureAreas || []).forEach(area => {
        failures[area] = (failures[area] || 0) + 1;
      });
    });

    const commonFailures = Object.entries(failures)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([area]) => area);

    return {
      totalRun: simulations.length,
      lastRunDate: simulations[0].createdAt,
      lastSuccessRate: simulations[0].prediction?.successRate || 0,
      averageSuccessRate: avgSuccess,
      commonFailures,
      improvementAreas: commonFailures // Same for now
    };
  }

  _buildBehaviorContext(activities, skills) {
    // Preferred practice time
    const hourCounts = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    activities.forEach(a => {
      const hour = new Date(a.createdAt).getHours();
      if (hour >= 5 && hour < 12) hourCounts.morning++;
      else if (hour >= 12 && hour < 17) hourCounts.afternoon++;
      else if (hour >= 17 && hour < 21) hourCounts.evening++;
      else hourCounts.night++;
    });
    const preferredTime = Object.keys(hourCounts).reduce((a, b) => 
      hourCounts[a] > hourCounts[b] ? a : b
    );

    // Sessions per week
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const lastWeekSessions = activities.filter(a => new Date(a.createdAt) >= sevenDaysAgo).length;

    // Consistency score (based on streak and regularity)
    const streak = this._calculateStreak(activities);
    const consistencyScore = Math.min(100, (streak.current / 7) * 100);

    // Last active
    const lastActive = activities[0]?.createdAt || new Date();
    const daysSinceActive = this._calculateDaysSince(lastActive);

    // Learning preferences
    const codingCount = activities.filter(a => a.type?.includes('Practice') || a.type?.includes('Coding')).length;
    const learningCount = activities.filter(a => a.type?.includes('Learning') || a.type?.includes('Course')).length;
    const quizCount = activities.filter(a => a.type?.includes('Quiz')).length;

    return {
      preferredPracticeTime: preferredTime,
      averageSessionsPerWeek: lastWeekSessions,
      consistencyScore: Math.round(consistencyScore),
      
      lastActiveDate: lastActive,
      daysSinceLastActive: daysSinceActive,
      activeStreak: streak.current,
      
      prefersCoding: codingCount > learningCount,
      prefersQuizzes: quizCount > learningCount,
      skipsTutorials: learningCount < activities.length * 0.2
    };
  }

  // Helpers
  _calculateDaysSince(date) {
    if (!date) return null;
    const now = new Date();
    const then = new Date(date);
    return Math.floor((now - then) / (1000 * 60 * 60 * 24));
  }

  _calculateStreak(activities) {
    if (activities.length === 0) return { current: 0, longest: 0 };

    const sortedDates = activities
      .map(a => {
        const date = new Date(a.createdAt);
        date.setHours(0, 0, 0, 0);
        return date.getTime();
      })
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => b - a);

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let currentDate = today.getTime();

    for (const practiceDate of sortedDates) {
      const diffDays = Math.floor((currentDate - practiceDate) / (1000 * 60 * 60 * 24));
      
      if (diffDays === tempStreak) {
        tempStreak++;
        if (tempStreak === diffDays + 1) currentStreak = tempStreak;
      } else if (diffDays > tempStreak) {
        break;
      }
      
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    return { current: currentStreak, longest: longestStreak };
  }

  _calculateAveragePerformance(performances) {
    if (performances.length === 0) return 'unknown';
    
    const scores = {
      excellent: 4,
      good: 3,
      average: 2,
      poor: 1
    };
    
    const avgScore = performances.reduce((sum, p) => sum + (scores[p] || 2), 0) / performances.length;
    
    if (avgScore >= 3.5) return 'excellent';
    if (avgScore >= 2.5) return 'good';
    if (avgScore >= 1.5) return 'average';
    return 'poor';
  }

  _calculateImprovementRate(activities, skills) {
    const practiceActivities = activities.filter(a => a.skillId);
    if (practiceActivities.length === 0) return 0;

    const improvementCount = practiceActivities.filter(a => {
      const skill = skills.find(s => s._id.toString() === a.skillId?.toString());
      if (!skill) return false;
      
      // Check if practice improved the skill
      const history = skill.practiceHistory || [];
      const practiceEntry = history.find(p => 
        new Date(p.date).toDateString() === new Date(a.createdAt).toDateString()
      );
      
      return practiceEntry && practiceEntry.masteryGain > 0;
    }).length;

    return Math.round((improvementCount / practiceActivities.length) * 100);
  }
}

export default new AIContextSyncService();
