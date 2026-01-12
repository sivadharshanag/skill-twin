import mongoose from 'mongoose';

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
  avatar: {
    type: String,
    default: 'AS'
  },
  role: {
    type: String,
    enum: ['student', 'recruiter'],
    default: 'student'
  },
  // Resume and integrations
  resumePath: {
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
  // Onboarding data
  onboarding: {
    completed: { type: Boolean, default: false },
    targetRole: { type: String, default: '' },
    hoursPerDay: { type: Number, default: 2 },
    targetWeeks: { type: Number, default: 4 },
    experienceLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' }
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

export default mongoose.model('User', userSchema);
