import mongoose from 'mongoose';

const keystrokeEventSchema = new mongoose.Schema({
  timestamp: { type: Date, required: true },
  key: { type: String, required: true },
  eventType: { type: String, enum: ['keydown', 'keyup'], required: true },
  code: { type: String }, // Current code state at this moment
  cursorPosition: { type: Number }
});

const pauseEventSchema = new mongoose.Schema({
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  duration: { type: Number }, // in seconds
  codeBeforePause: { type: String },
  codeAfterPause: { type: String }
});

const stressMetricSchema = new mongoose.Schema({
  timepoint: { type: Number, required: true }, // seconds elapsed
  typingSpeed: { type: Number }, // chars per minute
  backspaceRate: { type: Number }, // backspaces per minute
  pauseFrequency: { type: Number }, // pauses in last minute
  codeLength: { type: Number } // total characters
});

const pressureSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  problemId: {
    type: String,
    required: true
  },
  problemTitle: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  timeLimit: {
    type: Number, // in seconds
    required: true
  },
  startTime: {
    type: Date,
    required: true,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  timeSpent: {
    type: Number // in seconds
  },
  keystrokeEvents: [keystrokeEventSchema],
  pauseEvents: [pauseEventSchema],
  stressMetrics: [stressMetricSchema],
  submittedCode: {
    type: String
  },
  completionStatus: {
    type: String,
    enum: ['in-progress', 'completed', 'timeout', 'abandoned'],
    default: 'in-progress'
  },
  analysis: {
    pressureScore: {
      type: Number,
      min: 0,
      max: 100
    },
    stressLevel: {
      type: String,
      enum: ['low', 'moderate', 'high', 'extreme']
    },
    stressTimeline: [{
      intervalIndex: Number,
      timeElapsed: Number,
      timeRemaining: Number,
      stressIntensity: Number,
      indicators: {
        backspaceRate: Number,
        pauseCount: Number,
        avgPauseDuration: Number,
        typingSpeed: Number,
        timePressure: Number
      },
      events: {
        keystrokes: Number,
        deletions: Number,
        pauses: Number
      }
    }],
    panicMoments: [{
      timestamp: Date,
      reason: String,
      severity: { type: String, enum: ['mild', 'moderate', 'severe'] }
    }],
    performanceMetrics: {
      averageTypingSpeed: Number,
      peakTypingSpeed: Number,
      totalPauses: Number,
      longestPause: Number,
      backspacePercentage: Number,
      productivityRate: Number // useful code vs deletions
    },
    performanceDegradation: {
      degradationDetected: Boolean,
      maxDegradation: Number,
      metrics: [{
        interval: Number,
        minute: Number,
        accuracy: Number,
        speed: Number,
        decisionLatency: Number,
        degradation: Number,
        baseline: {
          accuracy: Number,
          speed: Number
        }
      }],
      baseline: {
        accuracy: Number,
        speed: Number
      }
    },
    recommendations: [String],
    timeManagement: {
      planningPhase: Number, // seconds spent before typing
      implementationPhase: Number,
      debuggingPhase: Number,
      rushingDetected: Boolean
    }
  },
  insights: {
    aiAnalysis: String,
    strengthsUnderPressure: [String],
    weaknessesUnderPressure: [String],
    comparisonToNoPressure: String
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
pressureSessionSchema.index({ userId: 1, createdAt: -1 });
pressureSessionSchema.index({ completionStatus: 1 });
pressureSessionSchema.index({ difficulty: 1 });

// Method to calculate time remaining
pressureSessionSchema.methods.getTimeRemaining = function() {
  if (this.completionStatus !== 'in-progress') return 0;
  
  const elapsed = (Date.now() - this.startTime.getTime()) / 1000;
  const remaining = Math.max(0, this.timeLimit - elapsed);
  
  return Math.floor(remaining);
};

// Method to add keystroke event
pressureSessionSchema.methods.addKeystroke = function(key, eventType, code, cursorPosition) {
  this.keystrokeEvents.push({
    timestamp: new Date(),
    key,
    eventType,
    code,
    cursorPosition
  });
};

// Method to record pause
pressureSessionSchema.methods.recordPause = function(startTime, endTime, codeBeforePause, codeAfterPause) {
  const duration = (endTime - startTime) / 1000; // convert to seconds
  
  this.pauseEvents.push({
    startTime,
    endTime,
    duration,
    codeBeforePause,
    codeAfterPause
  });
};

const PressureSession = mongoose.model('PressureSession', pressureSessionSchema);

export default PressureSession;
