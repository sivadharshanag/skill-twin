import mongoose from 'mongoose';

// Sub-schema for experience entries
const experienceSchema = new mongoose.Schema({
  company: { type: String, default: '' },
  role: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  current: { type: Boolean, default: false },
  description: { type: String, default: '' }
}, { _id: false });

// Sub-schema for project entries
const projectSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  techStack: [{ type: String }],
  githubUrl: { type: String, default: '' },
  liveUrl: { type: String, default: '' }
}, { _id: false });

// Sub-schema for certification entries
const certificationSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  issuer: { type: String, default: '' },
  issueDate: { type: String, default: '' },
  expiryDate: { type: String, default: '' },
  credentialId: { type: String, default: '' },
  credentialUrl: { type: String, default: '' }
}, { _id: false });

// Sub-schema for education
const educationSchema = new mongoose.Schema({
  degree: { type: String, default: '' },
  university: { type: String, default: '' },
  year: { type: Number, default: 0 },
  major: { type: String, default: '' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    select: false // Don't return password in queries by default
  },

  // OAuth providers (students only)
  oauth: {
    google: {
      id: { type: String, default: '' },
      email: { type: String, default: '' },
      picture: { type: String, default: '' }
    },
    github: {
      id: { type: String, default: '' },
      username: { type: String, default: '' }
    }
  },
  avatar: {
    type: String,
    default: 'AS'
  },
  role: {
    type: String,
    enum: ['student', 'recruiter'],
    default: 'student'
  },

  // Profile details
  bio: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: ''
  },
  linkedinUrl: {
    type: String,
    default: ''
  },
  portfolioUrl: {
    type: String,
    default: ''
  },
  yearsOfExperience: {
    type: Number,
    default: 0
  },

  // Skills (array of skill names for quick access)
  skills: [{
    type: String
  }],

  // Experience, Projects, Education, Certifications
  experiences: [experienceSchema],
  projects: [projectSchema],
  education: educationSchema,
  certifications: [certificationSchema],

  // Resume and integrations
  resumePath: {
    type: String,
    default: ''
  },
  resumeFileName: {
    type: String,
    default: ''
  },
  resumeAnalyzed: {
    type: Boolean,
    default: false
  },
  githubUsername: {
    type: String,
    default: ''
  },
  githubVerified: {
    type: Boolean,
    default: false
  },
  githubToken: {
    type: String,
    default: '',
    select: false // Don't return token in queries
  },
  githubStats: {
    repos: { type: Number, default: 0 },
    followers: { type: Number, default: 0 },
    contributions: { type: Number, default: 0 }
  },
  githubData: {
    profile: {
      name: String,
      avatar: String,
      bio: String,
    },
    languages: [{
      language: String,
      count: Number,
    }],
    contributions: [{
      date: String,
      count: Number,
    }],
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastSynced: Date,
  },
  leetcodeUsername: {
    type: String,
    default: ''
  },
  leetcodeVerified: {
    type: Boolean,
    default: false
  },
  leetcodeStats: {
    solved: { type: Number, default: 0 },
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 },
    ranking: { type: Number, default: 0 }
  },
  leetcodeData: {
    profile: {
      realName: String,
      avatar: String,
      aboutMe: String,
      reputation: Number,
      ranking: Number,
      problemsSolved: {
        all: Number,
        easy: Number,
        medium: Number,
        hard: Number,
      },
    },
    contributions: [{
      date: String,
      count: Number,
    }],
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    contest: {
      rating: Number,
      globalRanking: Number,
      totalParticipants: Number,
      topPercentage: Number,
      contestsAttended: Number,
    },
    lastSynced: Date,
  },
  // Onboarding data
  onboarding: {
    completed: { type: Boolean, default: false },
    currentStep: { type: Number, default: 0 },

    // Step 1: Career Goals
    targetRole: { type: String, default: '' },
    experienceLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    targetTimeline: { type: String, enum: ['3months', '6months', '1year'], default: '6months' },
    targetDate: { type: Date },

    // Step 2: Current Skills (handled separately in skills array)
    resumeUploaded: { type: Boolean, default: false },
    githubConnected: { type: Boolean, default: false },

    // Step 3: Learning Availability
    hoursPerDay: { type: Number, default: 2 },
    availableDays: [{ type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }],
    preferredTime: { type: String, enum: ['morning', 'afternoon', 'evening', 'night'], default: 'evening' },
    unavailableDates: [{ type: Date }],

    // Step 4: Learning Preferences
    learningStyle: { type: String, enum: ['video', 'reading', 'projects', 'mixed'], default: 'mixed' },
    focusArea: { type: String, enum: ['interview', 'projects', 'learning', 'all'], default: 'all' },
    difficultyProgression: { type: String, enum: ['gradual', 'balanced', 'challenging'], default: 'balanced' },

    // Step 5: Additional Goals
    additionalSkills: [{ type: String }],
    targetCertifications: [{ type: String }],
    openToFreelancing: { type: Boolean, default: false }
  },

  // Learning Tracks
  learningTracks: {
    goalTrack: {
      skills: [{ type: String }],
      timePercentage: { type: Number, default: 70 },
      hoursPerDay: { type: Number, default: 0 },
      currentFocus: { type: String, default: '' }
    },
    personalTrack: {
      skills: [{ type: String }],
      timePercentage: { type: Number, default: 30 },
      hoursPerDay: { type: Number, default: 0 },
      currentFocus: { type: String, default: '' }
    }
  },

  // Email Preferences
  emailPreferences: {
    dailyReminder: { type: Boolean, default: true },
    reminderTime: { type: String, default: '18:45' },
    reminderDays: [{ type: String }],
    weeklyReport: { type: Boolean, default: true },
    weeklyReportDay: { type: String, default: 'Sunday' },
    weeklyReportTime: { type: String, default: '20:00' },
    milestoneEmails: { type: Boolean, default: true },
    decayWarnings: { type: Boolean, default: true },
    motivationalEmails: { type: Boolean, default: true },
    frequency: { type: String, enum: ['minimal', 'balanced', 'maximum'], default: 'balanced' }
  },

  // Progress Tracking
  weeklyProgress: {
    currentWeek: { type: Number, default: 0 },
    goalTrackHours: { type: Number, default: 0 },
    personalTrackHours: { type: Number, default: 0 },
    targetGoalHours: { type: Number, default: 0 },
    targetPersonalHours: { type: Number, default: 0 },
    sessionsCompleted: { type: Number, default: 0 },
    lastReset: { type: Date, default: Date.now }
  },
  // Cognitive Metrics (from Thought-to-Code Alignment Engine)
  cognitiveMetrics: {
    planningMaturity: { type: Number, default: 50, min: 0, max: 100 },
    executionDiscipline: { type: Number, default: 50, min: 0, max: 100 },
    problemSolvingStability: { type: Number, default: 50, min: 0, max: 100 },
    interviewReadinessFactor: { type: Number, default: 50, min: 0, max: 100 },
    lastUpdated: Date
  },

  // Cognitive Score (for admin analytics)
  cognitiveScore: {
    planningMaturity: { type: Number, default: 50, min: 0, max: 100 },
    executionDiscipline: { type: Number, default: 50, min: 0, max: 100 },
    problemSolvingStability: { type: Number, default: 50, min: 0, max: 100 },
    overallScore: { type: Number, default: 50, min: 0, max: 100 },
    lastUpdated: { type: Date, default: Date.now }
  },

  // Overall metrics
  readinessScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'high'
  },
  totalLearningHours: {
    type: Number,
    default: 0
  },
  streak: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastActivityDate: { type: Date }
  },
  lastLoginAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
userSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Indexes for performance (Phase 2.1)
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 }); // Filter by role
userSchema.index({ readinessScore: -1 }); // Leaderboard
userSchema.index({ 'streak.current': -1 }); // Active users

export default mongoose.model('User', userSchema);
