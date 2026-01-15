import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['frontend', 'backend', 'database', 'devops', 'softskills', 'algorithms', 'design', 'cloud', 'mobile', 'security', 'data', 'ml', 'ai', 'testing', 'tools', 'languages', 'frameworks', 'other'],
    default: 'other'
  },
  // 4 Dimensions of Skill Twin
  mastery: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  stability: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  confidence: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  retention: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  // Computed status
  status: {
    type: String,
    enum: ['strong', 'developing', 'weak'],
    default: 'weak'
  },
  // Practice history
  practiceHistory: [{
    date: { type: Date, default: Date.now },
    duration: { type: Number }, // minutes
    scoreImprovement: {
      mastery: { type: Number, default: 0 },
      stability: { type: Number, default: 0 },
      confidence: { type: Number, default: 0 },
      retention: { type: Number, default: 0 }
    },
    activityType: { type: String, enum: ['quiz', 'project', 'tutorial', 'challenge'] }
  }],
  // Timestamps
  lastPracticed: {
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

// Calculate status based on mastery
skillSchema.pre('save', function(next) {
  const avgScore = (this.mastery + this.stability + this.confidence + this.retention) / 4;
  if (avgScore >= 70) {
    this.status = 'strong';
  } else if (avgScore >= 50) {
    this.status = 'developing';
  } else {
    this.status = 'weak';
  }
  this.updatedAt = new Date();
  next();
});

// Index for faster queries
skillSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model('Skill', skillSchema);
