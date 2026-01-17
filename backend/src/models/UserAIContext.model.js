import mongoose from 'mongoose';

/**
 * UserAIContext Model
 * 
 * DUAL STORAGE STRATEGY:
 * - This collection stores ALL user data in ONE place for AI analysis
 * - Original collections (User, Skill, Activity, etc.) remain for app functionality
 * - When data changes anywhere, it's synced to BOTH places:
 *   1. Original collection (for app queries)
 *   2. UserAIContext (for AI queries)
 * 
 * WHY:
 * - AI gets complete user picture in single query (fast)
 * - AI responses are more personalized and context-aware
 * - Easy to add new AI features
 * - Tracks user evolution over time
 */

const userAIContextSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },

  // === PROFILE DATA ===
  profile: {
    name: String,
    email: String,
    targetRole: String,
    experienceLevel: String, // beginner, intermediate, advanced
    yearsOfExperience: Number,
    location: String,
    bio: String,
    
    // Onboarding preferences
    hoursPerDay: Number,
    targetTimeline: String, // 3months, 6months, 1year
    learningStyle: String, // visual, hands-on, reading, mixed
    focusArea: String, // dsa, webdev, interview, all
    availableDays: [String], // ['Monday', 'Tuesday', ...]
    
    // Learning tracks
    goalTrackSkills: [String], // 70% focus - career skills
    personalTrackSkills: [String], // 30% focus - interest skills
  },

  // === SKILLS SUMMARY ===
  skills: {
    total: { type: Number, default: 0 },
    strong: { type: Number, default: 0 }, // mastery >= 70
    developing: { type: Number, default: 0 }, // mastery 40-69
    weak: { type: Number, default: 0 }, // mastery < 40
    
    // Detailed skill list with current state
    list: [{
      name: String,
      category: String, // Frontend, Backend, DSA, etc.
      mastery: Number,
      stability: Number,
      confidence: Number,
      retention: Number,
      status: String, // weak, developing, strong
      lastPracticed: Date,
      practiceCount: Number, // Total practice sessions
      daysSinceLastPractice: Number
    }],
    
    // Aggregated by category
    byCategory: [{
      category: String,
      count: Number,
      avgMastery: Number,
      skills: [String] // skill names
    }],
    
    // Top 3 strongest and weakest
    topSkills: [String],
    weakestSkills: [String]
  },

  // === PRACTICE PATTERNS ===
  practice: {
    totalSessions: { type: Number, default: 0 },
    totalMinutes: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    averageSessionDuration: { type: Number, default: 0 }, // minutes
    
    // Recent activity (last 30 days)
    recentSessions: { type: Number, default: 0 },
    recentMinutes: { type: Number, default: 0 },
    
    // Performance trends
    averagePerformance: String, // excellent, good, average, poor
    improvementRate: Number, // % of sessions that improved skills
    
    // Time distribution
    codingMinutes: { type: Number, default: 0 },
    learningMinutes: { type: Number, default: 0 },
    quizMinutes: { type: Number, default: 0 },
    
    // Last practice details
    lastPracticeDate: Date,
    lastPracticeSkill: String,
    lastPracticePerformance: String
  },

  // === LEARNING VELOCITY ===
  velocity: {
    skillsImprovedLast7Days: { type: Number, default: 0 },
    skillsImprovedLast30Days: { type: Number, default: 0 },
    avgMasteryGainPerWeek: { type: Number, default: 0 },
    learningPace: String, // fast, moderate, slow
  },

  // === READINESS & GOALS ===
  readiness: {
    score: { type: Number, default: 0 }, // 0-100
    riskLevel: { type: String, default: 'high' }, // low, medium, high
    interviewReady: { type: Boolean, default: false }, // score >= 75
    
    // Target progress
    targetDate: Date,
    daysRemaining: Number,
    onTrack: { type: Boolean, default: false },
    
    // Gap analysis
    missingSkills: [String], // Skills needed for target role
    weakAreas: [String] // Categories that need improvement
  },

  // === INTEGRATIONS DATA ===
  integrations: {
    github: {
      connected: { type: Boolean, default: false },
      username: String,
      totalRepos: Number,
      totalCommits: Number,
      topLanguages: [String],
      currentStreak: Number,
      contributionsLast30Days: Number
    },
    
    leetcode: {
      connected: { type: Boolean, default: false },
      username: String,
      totalSolved: Number,
      easySolved: Number,
      mediumSolved: Number,
      hardSolved: Number,
      currentStreak: Number,
      ranking: Number
    }
  },

  // === ROADMAP PROGRESS ===
  roadmap: {
    exists: { type: Boolean, default: false },
    currentWeek: Number,
    totalWeeks: Number,
    completedWeeks: Number,
    completedTasks: Number,
    totalTasks: Number,
    progressPercentage: Number,
    
    // Current focus
    currentFocus: String,
    upcomingMilestones: [String]
  },

  // === SIMULATION HISTORY ===
  simulations: {
    totalRun: { type: Number, default: 0 },
    lastRunDate: Date,
    lastSuccessRate: Number,
    averageSuccessRate: Number,
    
    // Common failure areas
    commonFailures: [String],
    improvementAreas: [String]
  },

  // === BEHAVIORAL PATTERNS ===
  behavior: {
    preferredPracticeTime: String, // morning, afternoon, evening, night
    averageSessionsPerWeek: Number,
    consistencyScore: Number, // 0-100, how regular is practice
    
    // Engagement signals
    lastActiveDate: Date,
    daysSinceLastActive: Number,
    activeStreak: Number, // consecutive days active
    
    // Learning preferences (inferred from behavior)
    prefersCoding: Boolean, // more coding vs learning
    prefersQuizzes: Boolean,
    skipsTutorials: Boolean
  },

  // === AI CONVERSATION HISTORY ===
  aiInteractions: {
    totalQuestions: { type: Number, default: 0 },
    lastQuestionDate: Date,
    commonTopics: [String], // What user asks about most
    
    // Recent questions (for context continuity)
    recentQuestions: [{
      question: String,
      timestamp: Date,
      context: String // What page/feature they were using
    }]
  },

  // === METADATA ===
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  
  version: {
    type: Number,
    default: 1
  },
  
  // Track which data sources have been synced
  syncStatus: {
    profile: { synced: Boolean, lastSync: Date },
    skills: { synced: Boolean, lastSync: Date },
    activities: { synced: Boolean, lastSync: Date },
    roadmap: { synced: Boolean, lastSync: Date },
    simulations: { synced: Boolean, lastSync: Date },
    integrations: { synced: Boolean, lastSync: Date }
  }
}, {
  timestamps: true, // createdAt, updatedAt
  collection: 'user_ai_contexts'
});

// Indexes for fast AI queries
userAIContextSchema.index({ userId: 1 });
userAIContextSchema.index({ 'readiness.score': -1 });
userAIContextSchema.index({ 'practice.currentStreak': -1 });
userAIContextSchema.index({ lastUpdated: -1 });

// Virtual: Get complete AI context as formatted string (for AI prompts)
userAIContextSchema.virtual('aiPromptContext').get(function() {
  return `
User Profile:
- Name: ${this.profile.name}
- Target Role: ${this.profile.targetRole}
- Experience Level: ${this.profile.experienceLevel}
- Learning Style: ${this.profile.learningStyle}
- Focus Area: ${this.profile.focusArea}

Skill Status:
- Total Skills: ${this.skills.total}
- Strong: ${this.skills.strong}, Developing: ${this.skills.developing}, Weak: ${this.skills.weak}
- Top Skills: ${this.skills.topSkills.join(', ')}
- Needs Work: ${this.skills.weakestSkills.join(', ')}

Practice Patterns:
- Current Streak: ${this.practice.currentStreak} days
- Total Sessions: ${this.practice.totalSessions}
- Avg Performance: ${this.practice.averagePerformance}
- Last Practiced: ${this.practice.lastPracticeSkill} (${this.practice.lastPracticePerformance})

Readiness:
- Score: ${this.readiness.score}%
- Risk Level: ${this.readiness.riskLevel}
- Interview Ready: ${this.readiness.interviewReady ? 'Yes' : 'No'}
${this.readiness.daysRemaining ? `- Days to Target: ${this.readiness.daysRemaining}` : ''}

Integrations:
${this.integrations.github.connected ? `- GitHub: @${this.integrations.github.username} (${this.integrations.github.totalSolved || 0} contributions)` : ''}
${this.integrations.leetcode.connected ? `- LeetCode: @${this.integrations.leetcode.username} (${this.integrations.leetcode.totalSolved || 0} solved)` : ''}

Behavioral Insights:
- Consistency: ${this.behavior.consistencyScore}%
- Active Streak: ${this.behavior.activeStreak} days
- Learning Pace: ${this.velocity.learningPace}
  `.trim();
});

// Method: Check if data is stale (needs refresh)
userAIContextSchema.methods.isStale = function() {
  const hoursSinceUpdate = (Date.now() - this.lastUpdated) / (1000 * 60 * 60);
  return hoursSinceUpdate > 1; // Stale if not updated in 1 hour
};

// Static method: Get or create context for user
userAIContextSchema.statics.getOrCreate = async function(userId) {
  let context = await this.findOne({ userId });
  if (!context) {
    context = await this.create({ userId });
  }
  return context;
};

// Indexes for performance (Phase 2.1)
userAIContextSchema.index({ userId: 1 }, { unique: true });
userAIContextSchema.index({ 'readiness.score': -1 }); // Top performers
userAIContextSchema.index({ 'practice.currentStreak': -1 }); // Leaderboard
userAIContextSchema.index({ lastUpdated: -1 }); // Find stale data

const UserAIContext = mongoose.model('UserAIContext', userAIContextSchema);

export default UserAIContext;
