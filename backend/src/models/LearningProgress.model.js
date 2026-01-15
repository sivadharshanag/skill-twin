import mongoose from 'mongoose';

const learningProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  skillName: {
    type: String,
    required: true
  },
  completedResources: [{
    resourceId: { type: String, required: true },
    title: { type: String },
    completedAt: { type: Date, default: Date.now },
    estimatedMinutes: { type: Number, default: 0 }
  }],
  totalTimeSpent: {
    type: Number,
    default: 0 // estimated minutes based on completed resources
  },
  // Extra user data for resources (notes, ratings, etc.)
  resourceData: {
    type: Map,
    of: new mongoose.Schema({
      notes: { type: String, default: '' },
      rating: { type: Number, min: 1, max: 5 },
      isHelpful: { type: Boolean },
      lastUpdated: { type: Date, default: Date.now }
    }, { _id: false }),
    default: {}
  },
  learningPhaseComplete: {
    type: Boolean,
    default: false
  },
  practiceUnlocked: {
    type: Boolean,
    default: false
  },
  lastLearningDate: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String // user's personal notes for this skill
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

// Compound index for faster queries
learningProgressSchema.index({ userId: 1, skillName: 1 }, { unique: true });

// Update timestamps on save
learningProgressSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  this.lastLearningDate = new Date();
  
  // Calculate total time spent from completed resources
  this.totalTimeSpent = this.completedResources.reduce(
    (sum, resource) => sum + (resource.estimatedMinutes || 0), 
    0
  );
  
  // Auto-unlock practice if completed enough resources (3+) or time spent (30+ min)
  if (this.completedResources.length >= 3 || this.totalTimeSpent >= 30) {
    this.practiceUnlocked = true;
  }
  
  next();
});

export default mongoose.model('LearningProgress', learningProgressSchema);
