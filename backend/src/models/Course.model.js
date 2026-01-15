import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['youtube', 'docs', 'article', 'practice', 'github', 'video', 'book'],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  duration: String, // e.g., "2h 30m", "10 min read"
  description: String
});

const moduleSchema = new mongoose.Schema({
  week: {
    type: Number,
    required: true
  },
  topic: {
    type: String,
    required: true
  },
  hours: {
    type: Number,
    required: true
  },
  resources: [resourceSchema],
  learningObjectives: [String],
  practiceProjects: [String]
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true
  },
  slug: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['coding', 'tech', 'business', 'ai-ml', 'data-science', 'devops', 'mobile', 'design', 'other'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'intermediate'
  },
  estimatedHours: {
    type: Number,
    required: true // Total course hours
  },
  weeklyCommitment: {
    type: Number,
    required: true // Recommended hours per week
  },
  durationWeeks: {
    type: Number,
    required: true // Total course duration in weeks
  },
  prerequisites: [{
    type: String // Course slugs or skill names
  }],
  skillTwinImpact: {
    type: Map,
    of: Number, // e.g., { frontend: +15, problemSolving: +10 }
    default: {}
  },
  modules: [moduleSchema],
  resources: [resourceSchema], // Overview/general resources
  quizzes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz'
  }],
  tags: [String],
  thumbnailUrl: String,
  isActive: {
    type: Boolean,
    default: true
  },
  enrolledCount: {
    type: Number,
    default: 0
  },
  completionRate: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: String,
    default: 'system'
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
courseSchema.index({ category: 1, difficulty: 1 });
courseSchema.index({ tags: 1 });

// Virtual for calculating completion percentage
courseSchema.virtual('totalModules').get(function() {
  return this.modules.length;
});

courseSchema.set('toJSON', { virtuals: true });
courseSchema.set('toObject', { virtuals: true });

const Course = mongoose.model('Course', courseSchema);

export default Course;
