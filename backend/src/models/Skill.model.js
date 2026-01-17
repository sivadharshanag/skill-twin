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

// Phase 2.2: Calculate skill decay (2% mastery loss per week)
skillSchema.methods.calculateDecay = function() {
  if (!this.lastPracticed) return { daysSincePractice: 0, decayPercentage: 0, isDecaying: false };
  
  const now = new Date();
  const daysSincePractice = Math.floor((now - this.lastPracticed) / (1000 * 60 * 60 * 24));
  const weeksSincePractice = daysSincePractice / 7;
  const decayPercentage = Math.min(weeksSincePractice * 2, 20); // Max 20% decay
  
  return {
    daysSincePractice,
    decayPercentage: Math.round(decayPercentage * 10) / 10, // Round to 1 decimal
    isDecaying: daysSincePractice >= 7,
    severity: daysSincePractice >= 14 ? 'high' : daysSincePractice >= 7 ? 'medium' : 'none'
  };
};

// Phase 2.2: Apply decay to mastery (called by cron or on-demand)
skillSchema.methods.applyDecay = function() {
  const decay = this.calculateDecay();
  if (decay.isDecaying && decay.decayPercentage > 0) {
    const originalMastery = this.mastery;
    this.mastery = Math.max(0, this.mastery - decay.decayPercentage);
    this.stability = Math.max(0, this.stability - decay.decayPercentage * 0.5); // Half decay for stability
    return {
      applied: true,
      originalMastery,
      newMastery: this.mastery,
      decayAmount: originalMastery - this.mastery
    };
  }
  return { applied: false };
};

// Indexes for faster queries (Phase 2.1 Performance)
skillSchema.index({ userId: 1, name: 1 }, { unique: true }); // Unique skill per user
skillSchema.index({ userId: 1, category: 1 }); // Filter by category
skillSchema.index({ userId: 1, status: 1 }); // Filter by status
skillSchema.index({ userId: 1, lastPracticed: -1 }); // Sort by recent practice
skillSchema.index({ userId: 1, mastery: -1 }); // Sort by mastery

export default mongoose.model('Skill', skillSchema);
