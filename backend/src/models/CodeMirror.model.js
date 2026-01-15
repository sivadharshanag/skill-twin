import mongoose from 'mongoose';

const executionStepSchema = new mongoose.Schema({
  stepNumber: { type: Number, required: true },
  lineNumber: { type: Number, required: true },
  code: { type: String, required: true },
  variableStates: [{
    name: String,
    value: String,
    type: String,
    scope: String
  }],
  callStack: [String],
  output: String,
  timestamp: { type: Number, required: true }
});

const executionTraceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ThoughtAlignment' },
  problemId: { type: String, required: true },
  
  // Code being traced
  code: { type: String, required: true },
  language: { type: String, enum: ['javascript', 'python', 'java', 'cpp', 'c'], required: true },
  
  // Execution trace
  executionSteps: [executionStepSchema],
  totalSteps: { type: Number, default: 0 },
  executionTime: { type: Number }, // milliseconds
  
  // Planned execution (from thought capture)
  plannedExecutionFlow: [{
    stepNumber: Number,
    description: String,
    expectedVariables: [String]
  }],
  
  // Analysis: Thought vs Execution
  alignment: {
    flowAlignment: { type: Number, min: 0, max: 100 }, // How well execution matched planned flow
    logicDivergence: [{
      step: Number,
      planned: String,
      actual: String,
      severity: { type: String, enum: ['minor', 'moderate', 'major'] }
    }],
    unexpectedBranches: [{
      lineNumber: Number,
      reason: String
    }],
    missingSteps: [String],
    extraSteps: [String]
  },
  
  // Debugging insights
  insights: {
    potentialBugs: [{
      lineNumber: Number,
      type: String, // 'infinite-loop', 'null-reference', 'off-by-one', etc.
      description: String,
      suggestion: String
    }],
    performanceIssues: [{
      lineNumber: Number,
      issue: String,
      impact: String
    }],
    logicErrors: [{
      lineNumber: Number,
      expected: String,
      actual: String,
      fix: String
    }]
  },
  
  // Visualization data
  visualization: {
    maxCallStackDepth: Number,
    loopIterations: [{
      lineNumber: Number,
      count: Number
    }],
    branchingPaths: [{
      condition: String,
      taken: Boolean,
      lineNumber: Number
    }]
  },
  
  status: { type: String, enum: ['running', 'completed', 'error', 'timeout'], default: 'running' },
  error: String,
  
  createdAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Indexes for performance
executionTraceSchema.index({ userId: 1, createdAt: -1 });
executionTraceSchema.index({ sessionId: 1 });

const CodeMirror = mongoose.model('CodeMirror', executionTraceSchema);

export default CodeMirror;
