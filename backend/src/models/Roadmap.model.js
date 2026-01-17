import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  reason: { type: String },
  duration: { type: String },
  type: { type: String, enum: ['mandatory', 'optional'], default: 'mandatory' },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
  skillName: { type: String }
});

const weekSchema = new mongoose.Schema({
  number: { type: Number, required: true },
  focus: { type: String, required: true },
  tasks: [taskSchema],
  progress: { type: Number, default: 0, min: 0, max: 100 }
});

const roadmapSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  targetRole: {
    type: String,
    required: true
  },
  experienceLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  weeklyHours: {
    type: Number,
    default: 10
  },
  totalWeeks: {
    type: Number,
    default: 4
  },
  weeks: [weekSchema],
  overallProgress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  // AI-generated analysis from onboarding
  aiAnalysis: {
    observation: { type: String },
    impact: { type: String }
  },
  // AI-generated insights
  aiRecommendations: [{
    date: { type: Date, default: Date.now },
    message: { type: String },
    priority: { type: String, enum: ['high', 'medium', 'low'] }
  }],
  generatedAt: {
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

// Calculate overall progress
roadmapSchema.methods.calculateProgress = function() {
  if (!this.weeks || this.weeks.length === 0) return 0;
  
  let totalTasks = 0;
  let completedTasks = 0;
  
  this.weeks.forEach(week => {
    week.tasks.forEach(task => {
      totalTasks++;
      if (task.completed) completedTasks++;
    });
    
    // Update week progress
    const weekTasks = week.tasks.length;
    const weekCompleted = week.tasks.filter(t => t.completed).length;
    week.progress = weekTasks > 0 ? Math.round((weekCompleted / weekTasks) * 100) : 0;
  });
  
  this.overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  return this.overallProgress;
};

roadmapSchema.pre('save', function(next) {
  this.calculateProgress();
  this.updatedAt = new Date();
  next();
});

// Indexes for performance (Phase 2.1)
roadmapSchema.index({ userId: 1 }, { unique: true });
roadmapSchema.index({ userId: 1, updatedAt: -1 }); // Recent roadmaps
roadmapSchema.index({ 'weeks.tasks.completed': 1 }); // Task completion

export default mongoose.model('Roadmap', roadmapSchema);
