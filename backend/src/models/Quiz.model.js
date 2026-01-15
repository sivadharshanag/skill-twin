import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'code', 'short-answer'],
    default: 'multiple-choice'
  },
  options: [{
    text: String,
    isCorrect: Boolean
  }],
  correctAnswer: String, // For non-MCQ questions
  explanation: String,
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  points: {
    type: Number,
    default: 1
  },
  timeLimit: {
    type: Number, // seconds
    default: 60
  }
});

const quizSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  moduleWeek: {
    type: Number // Which week/module this quiz belongs to
  },
  title: {
    type: String,
    required: true
  },
  description: String,
  questions: [questionSchema],
  passingScore: {
    type: Number,
    default: 70 // percentage
  },
  timeLimit: {
    type: Number // Total quiz time in minutes
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// User Quiz Attempt Schema
const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  answers: [{
    questionId: mongoose.Schema.Types.ObjectId,
    answer: String,
    isCorrect: Boolean,
    timeSpent: Number, // milliseconds
    confidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  score: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    required: true
  },
  passed: {
    type: Boolean,
    required: true
  },
  totalTimeSpent: {
    type: Number // milliseconds
  },
  averageTimePerQuestion: {
    type: Number // milliseconds
  },
  confidenceScore: {
    type: Number, // 0-100, based on answer speed and correctness
    default: 0
  },
  skillTwinUpdate: {
    type: Map,
    of: Number // Skills updated after quiz
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  attemptNumber: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Indexes
quizAttemptSchema.index({ userId: 1, quizId: 1 });
quizAttemptSchema.index({ userId: 1, courseId: 1 });

// Calculate confidence score based on timing
quizAttemptSchema.methods.calculateConfidence = function() {
  if (!this.answers || this.answers.length === 0) return 0;
  
  let confidenceSum = 0;
  this.answers.forEach(answer => {
    const timePerQuestion = answer.timeSpent / 1000; // convert to seconds
    
    // Fast answers (< 5s) on correct = high confidence
    // Slow answers (> 20s) on correct = low confidence
    // Wrong answers = lower confidence
    
    let confidence = 50; // base
    
    if (answer.isCorrect) {
      if (timePerQuestion < 5) {
        confidence = 90; // Very confident
      } else if (timePerQuestion < 10) {
        confidence = 75; // Confident
      } else if (timePerQuestion < 20) {
        confidence = 60; // Moderate
      } else {
        confidence = 40; // Low confidence despite correct answer
      }
    } else {
      if (timePerQuestion < 5) {
        confidence = 20; // Wrong + fast = guessing
      } else {
        confidence = 30; // Wrong + slow = confused
      }
    }
    
    confidenceSum += confidence;
  });
  
  this.confidenceScore = Math.round(confidenceSum / this.answers.length);
  return this.confidenceScore;
};

const Quiz = mongoose.model('Quiz', quizSchema);
const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);

export { Quiz, QuizAttempt };
