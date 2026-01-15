import mongoose from 'mongoose';

// Individual question/answer exchange
const exchangeSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['behavioral', 'technical', 'coding', 'system-design', 'follow-up'],
    required: true
  },
  question: {
    type: String,
    required: true
  },
  answer: {
    type: String
  },
  code: {
    type: String  // For coding questions
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  duration: {
    type: Number  // How long user took to answer (ms)
  },
  evaluation: {
    score: { type: Number, min: 0, max: 100 },
    feedback: { type: String },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    followUpNeeded: { type: Boolean, default: false }
  },
  aiState: {
    type: String,
    enum: ['listening', 'thinking', 'speaking', 'evaluating'],
    default: 'listening'
  }
});

// Replay event for timeline
const replayEventSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    required: true
  },
  eventType: {
    type: String,
    enum: ['question-asked', 'answer-started', 'answer-submitted', 'code-started', 
           'code-submitted', 'pause-detected', 'hesitation', 'confidence-spike', 
           'evaluation-complete', 'follow-up-triggered'],
    required: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed
  },
  aiCommentary: {
    type: String  // AI's analysis for replay theater
  }
});

const interviewSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Interview Configuration
  interviewType: {
    type: String,
    enum: ['behavioral', 'technical', 'full-loop', 'coding-only', 'system-design'],
    default: 'full-loop'
  },
  targetCompany: {
    type: String,
    default: 'Generic Tech'
  },
  targetRole: {
    type: String,
    default: 'Software Engineer'
  },
  difficulty: {
    type: String,
    enum: ['entry', 'mid', 'senior'],
    default: 'entry'
  },
  
  // Interview State
  status: {
    type: String,
    enum: ['not-started', 'in-progress', 'completed', 'abandoned'],
    default: 'not-started'
  },
  currentRound: {
    type: Number,
    default: 1
  },
  totalRounds: {
    type: Number,
    default: 4
  },
  
  // Exchanges (Q&A)
  exchanges: [exchangeSchema],
  
  // Replay Timeline
  replayEvents: [replayEventSchema],
  
  // Overall Evaluation
  overallScore: {
    type: Number,
    min: 0,
    max: 100
  },
  verdict: {
    type: String,
    enum: ['strong-hire', 'hire', 'lean-hire', 'lean-no-hire', 'no-hire', 'pending'],
    default: 'pending'
  },
  
  // Detailed Scores
  scores: {
    communication: { type: Number, min: 0, max: 100 },
    problemSolving: { type: Number, min: 0, max: 100 },
    technicalDepth: { type: Number, min: 0, max: 100 },
    codeQuality: { type: Number, min: 0, max: 100 },
    pressureHandling: { type: Number, min: 0, max: 100 }
  },
  
  // AI Insights
  aiSummary: {
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    recommendations: [{ type: String }],
    readinessAssessment: { type: String },
    comparativeAnalysis: { type: String }  // How this compares to past interviews
  },
  
  // Interview Personality (AI's persona)
  interviewerPersona: {
    name: { type: String, default: 'Alex' },
    style: { 
      type: String, 
      enum: ['friendly', 'technical', 'challenging', 'conversational'],
      default: 'friendly'
    },
    company: { type: String }
  },
  
  // Timing
  startedAt: {
    type: Date
  },
  completedAt: {
    type: Date
  },
  totalDuration: {
    type: Number  // Total interview duration in ms
  }
}, {
  timestamps: true
});

// Indexes
interviewSessionSchema.index({ userId: 1, createdAt: -1 });
interviewSessionSchema.index({ userId: 1, status: 1 });
interviewSessionSchema.index({ targetCompany: 1 });

export default mongoose.model('InterviewSession', interviewSessionSchema);
