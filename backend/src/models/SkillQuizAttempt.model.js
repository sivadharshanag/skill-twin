import mongoose from 'mongoose';

// Schema for individual quiz questions (AI-generated)
const skillQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'fill-blank', 'code-output'],
    default: 'multiple-choice'
  },
  options: [{
    type: String
  }],
  correctAnswer: {
    type: Number,  // Index of correct option for MCQ, 0/1 for true-false
    required: true
  },
  userAnswer: {
    type: Number,
    default: null
  },
  isCorrect: {
    type: Boolean,
    default: false
  },
  explanation: {
    type: String
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  timeSpent: {
    type: Number,  // milliseconds
    default: 0
  }
}, { _id: true });

// Main schema for skill-based quiz attempts
const skillQuizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Context - what this quiz is for
  skillName: {
    type: String,
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null
  },
  courseName: {
    type: String,
    default: null
  },
  weekNumber: {
    type: Number,
    default: null
  },
  weekTopic: {
    type: String,
    default: null
  },
  taskId: {
    type: String,
    default: null
  },
  // Quiz content
  questions: [skillQuestionSchema],
  totalQuestions: {
    type: Number,
    required: true
  },
  // Results
  score: {
    type: Number,  // Number of correct answers
    default: 0
  },
  percentage: {
    type: Number,  // Score percentage
    default: 0
  },
  passed: {
    type: Boolean,
    default: false
  },
  passingScore: {
    type: Number,
    default: 70  // 70% to pass
  },
  // Timing
  totalTimeSpent: {
    type: Number,  // Total milliseconds
    default: 0
  },
  averageTimePerQuestion: {
    type: Number,
    default: 0
  },
  // Status
  status: {
    type: String,
    enum: ['in-progress', 'completed', 'abandoned'],
    default: 'in-progress'
  },
  // Experience level at time of quiz
  experienceLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  // AI feedback after completion
  aiFeedback: {
    summary: String,
    strengths: [String],
    areasToImprove: [String],
    recommendedTopics: [String],
    encouragement: String
  },
  attemptNumber: {
    type: Number,
    default: 1
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
skillQuizAttemptSchema.index({ userId: 1, skillName: 1 });
skillQuizAttemptSchema.index({ userId: 1, courseId: 1, weekNumber: 1 });
skillQuizAttemptSchema.index({ userId: 1, status: 1 });
skillQuizAttemptSchema.index({ userId: 1, createdAt: -1 });

// Method to calculate and update score
skillQuizAttemptSchema.methods.calculateScore = function() {
  if (!this.questions || this.questions.length === 0) return 0;
  
  const correct = this.questions.filter(q => q.isCorrect).length;
  this.score = correct;
  this.percentage = Math.round((correct / this.totalQuestions) * 100);
  this.passed = this.percentage >= this.passingScore;
  
  // Calculate time stats
  const totalTime = this.questions.reduce((sum, q) => sum + (q.timeSpent || 0), 0);
  this.totalTimeSpent = totalTime;
  this.averageTimePerQuestion = Math.round(totalTime / this.totalQuestions);
  
  return this.percentage;
};

// Static method to get attempt history for a skill
skillQuizAttemptSchema.statics.getAttemptHistory = async function(userId, skillName, limit = 10) {
  return this.find({
    userId,
    skillName,
    status: 'completed'
  })
    .sort({ completedAt: -1 })
    .limit(limit)
    .select('score totalQuestions percentage passed totalTimeSpent completedAt attemptNumber')
    .lean();
};

// Static method to get attempt history for a course week
skillQuizAttemptSchema.statics.getCourseWeekAttempts = async function(userId, courseId, weekNumber, limit = 5) {
  return this.find({
    userId,
    courseId,
    weekNumber,
    status: 'completed'
  })
    .sort({ completedAt: -1 })
    .limit(limit)
    .select('score totalQuestions percentage passed totalTimeSpent completedAt attemptNumber')
    .lean();
};

// Static method to get user's best score for a skill
skillQuizAttemptSchema.statics.getBestAttempt = async function(userId, skillName) {
  return this.findOne({
    userId,
    skillName,
    status: 'completed'
  })
    .sort({ percentage: -1 })
    .lean();
};

const SkillQuizAttempt = mongoose.model('SkillQuizAttempt', skillQuizAttemptSchema);

export default SkillQuizAttempt;
