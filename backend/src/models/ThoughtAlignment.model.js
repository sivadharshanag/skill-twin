import mongoose from 'mongoose';

const thoughtAlignmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Problem details
  problemId: {
    type: String,
    required: true
  },
  problemTitle: {
    type: String,
    required: true
  },
  problemDifficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  problemCategory: {
    type: String,
    required: true
  },
  
  // Thought Capture (Before Coding)
  thoughtCapture: {
    explanation: {
      type: String,
      required: false
    },
    approachType: {
      type: String,
      enum: ['iterative', 'recursive', 'dynamic-programming', 'greedy', 'divide-conquer', 'backtracking', 'other'],
      required: false
    },
    plannedSteps: [{
      stepNumber: Number,
      description: String
    }],
    expectedTimeComplexity: String,
    expectedSpaceComplexity: String,
    identifiedEdgeCases: [String],
    voiceTranscript: String, // If voice input is used
    thinkingDuration: Number, // Seconds spent on planning
    captureMethod: {
      type: String,
      enum: ['text', 'voice', 'structured'],
      default: 'text'
    },
    capturedAt: {
      type: Date,
      default: Date.now
    }
  },
  
  // Code Implementation
  implementation: {
    code: {
      type: String,
      required: false
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'java', 'cpp', 'c'],
      required: false
    },
    implementedApproach: String,
    linesOfCode: Number,
    codingDuration: Number, // Seconds spent coding
    numberOfEdits: Number,
    majorRewrites: Number, // Complete logic changes
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  
  // AI Analysis Results
  analysis: {
    alignmentScore: {
      type: Number,
      min: 0,
      max: 100,
      required: false
    },
    
    // Detailed Breakdown
    scores: {
      approachAlignment: Number, // Did they stick to planned approach?
      stepConsistency: Number, // Followed planned steps?
      edgeCaseHandling: Number, // Handled identified cases?
      complexityAlignment: Number, // Matched expected complexity?
      codeQuality: Number // Clean implementation?
    },
    
    // Drift Analysis
    drifts: [{
      type: {
        type: String,
        enum: ['logic-switch', 'over-complication', 'under-implementation', 'missed-edge-case', 'approach-abandonment']
      },
      severity: {
        type: String,
        enum: ['minor', 'moderate', 'major']
      },
      description: String,
      location: String, // Line number or section
      impact: String
    }],
    
    // Strengths & Weaknesses
    strengths: [String],
    weaknesses: [String],
    
    // Recommendations
    recommendations: [{
      category: String,
      suggestion: String,
      priority: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    }],
    
    // AI Insights
    geminiAnalysis: {
      thoughtQuality: String,
      implementationQuality: String,
      alignmentSummary: String,
      interviewReadiness: String
    },
    
    analyzedAt: {
      type: Date,
      default: Date.now
    }
  },
  
  // SkillTwin Updates
  skillTwinImpact: {
    metricsUpdated: [{
      metric: String,
      previousValue: Number,
      newValue: Number,
      change: Number
    }],
    
    // Cognitive Metrics
    planningMaturity: Number, // 0-100
    executionDiscipline: Number, // 0-100
    problemSolvingStability: Number, // 0-100
    interviewReadinessFactor: Number, // 0-100
    
    // Learning Insights
    cognitivePatterns: [String],
    improvementAreas: [String]
  },
  
  // Session Metadata
  sessionDuration: Number, // Total time in seconds
  sessionCompleted: {
    type: Boolean,
    default: false
  },
  skillsTagged: [String], // Skills practiced in this session
  
  // Performance Tracking
  isPassed: Boolean, // If problem was solved correctly
  testCasesPassed: Number,
  testCasesTotal: Number,
  
}, {
  timestamps: true
});

// Indexes for performance
thoughtAlignmentSchema.index({ userId: 1, createdAt: -1 });
thoughtAlignmentSchema.index({ userId: 1, alignmentScore: -1 });
thoughtAlignmentSchema.index({ problemDifficulty: 1 });

// Virtual for alignment grade
thoughtAlignmentSchema.virtual('alignmentGrade').get(function() {
  const score = this.analysis?.alignmentScore || 0;
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
});

// Method to calculate total drift severity
thoughtAlignmentSchema.methods.getTotalDriftImpact = function() {
  if (!this.analysis?.drifts) return 0;
  
  const severityWeights = { minor: 1, moderate: 3, major: 5 };
  return this.analysis.drifts.reduce((total, drift) => {
    return total + (severityWeights[drift.severity] || 0);
  }, 0);
};

const ThoughtAlignment = mongoose.model('ThoughtAlignment', thoughtAlignmentSchema);

export default ThoughtAlignment;
