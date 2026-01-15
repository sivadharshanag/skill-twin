import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'paused', 'dropped'],
    default: 'active'
  },
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  completedModules: [{
    week: Number,
    completedAt: Date
  }],
  startDate: {
    type: Date,
    default: Date.now
  },
  targetCompletionDate: Date,
  actualCompletionDate: Date,
  weeklyHoursCommitted: {
    type: Number,
    required: true
  },
  // Integration with roadmap
  roadmapIntegration: {
    isIntegrated: {
      type: Boolean,
      default: false
    },
    startWeek: Number, // Which week in user's roadmap this starts
    adjustedSchedule: [{
      week: Number,
      hours: Number,
      topic: String
    }]
  },
  // Cognitive load tracking
  cognitiveLoadWarning: {
    wasWarned: Boolean,
    warningMessage: String,
    calculatedLoad: Number, // hours/week
    acceptedAnyway: Boolean
  },
  // Performance tracking
  quizScores: [{
    quizId: mongoose.Schema.Types.ObjectId,
    score: Number,
    attemptDate: Date
  }],
  averageQuizScore: {
    type: Number,
    default: 0
  },
  retentionScore: {
    type: Number, // Calculated from quiz performance over time
    default: 0
  },
  skillTwinImpact: {
    type: Map,
    of: Number // Actual skill improvements gained
  },
  notes: String
}, {
  timestamps: true
});

// Indexes
enrollmentSchema.index({ userId: 1, status: 1 });
enrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

// Calculate progress based on completed modules
enrollmentSchema.methods.updateProgress = function() {
  const course = this.courseId;
  if (course && course.modules) {
    const totalModules = course.modules.length;
    const completed = this.completedModules.length;
    this.progress = Math.round((completed / totalModules) * 100);
  }
  return this.progress;
};

const CourseEnrollment = mongoose.model('CourseEnrollment', enrollmentSchema);

export default CourseEnrollment;
