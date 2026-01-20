import mongoose from 'mongoose';

const ApplicationSchema = new mongoose.Schema({
  applicantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  applicantName: {
    type: String,
    default: ''
  },
  applicantEmail: {
    type: String,
    default: ''
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  coverLetter: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'selected', 'rejected', 'reviewing', 'shortlisted', 'interview', 'hired'],
    default: 'pending'
  },
  statusHistory: [{
    status: {
      type: String,
      enum: ['pending', 'under_review', 'selected', 'rejected', 'reviewing', 'shortlisted', 'interview', 'hired'],
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    note: String,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  aiInsights: {
    skillMatch: { type: Number, default: 0 },
    experienceScore: { type: Number, default: 0 },
    githubScore: { type: Number, default: 0 },
    leetcodeScore: { type: Number, default: 0 },
    educationScore: { type: Number, default: 0 },
    profileCompleteness: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 },
    aiMatchScore: { type: Number, default: 0 },
    hiringReadinessScore: { type: Number, default: 0 },
    projectAlignmentScore: { type: Number, default: 0 },
    strengths: [String],
    gaps: [String],
    riskFactorsList: [String],
    projectAnalysis: { type: String, default: '' },
    improvementSuggestions: [String],
    insights: [mongoose.Schema.Types.Mixed],
    recommendation: {
      type: String,
      enum: ['select', 'review', 'reject'],
      default: 'review'
    },
    aiSummary: { type: String, default: '' },
    interviewQuestions: [String],
    confidence: { type: Number, default: 0 },
    confidenceLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    confidenceScore: { type: Number, default: 0 },
    riskFactors: [{
      type: {
        type: String,
        enum: ['warning', 'concern', 'blocker']
      },
      message: String,
      category: {
        type: String,
        enum: ['skills', 'experience', 'activity', 'profile']
      }
    }],
    scoringBreakdown: {
      skillMatch: { type: Number, default: 0 },
      githubActivity: { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      profileCompleteness: { type: Number, default: 0 }
    }
  },
  rejectionFeedback: {
    status: String,
    statusMessage: String,
    reasons: [String],
    improvementAreas: [String],
    learningFocus: [String],
    encouragement: String,
    generatedAt: Date
  },
  appliedAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: Date
}, {
  timestamps: true
});

// Compound index for unique applications
ApplicationSchema.index({ applicantId: 1, jobId: 1 }, { unique: true });
ApplicationSchema.index({ jobId: 1, status: 1 });

export default mongoose.model('Application', ApplicationSchema);
