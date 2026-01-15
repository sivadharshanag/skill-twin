import mongoose from 'mongoose';

// Schema for DSA topic progress
const dsaTopicProgressSchema = new mongoose.Schema({
  topicId: {
    type: String,
    required: true
  },
  topicName: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  
  // Learning progress
  visualLearnsCompleted: {
    type: Number,
    default: 0
  },
  practiceProblemsCompleted: {
    type: Number,
    default: 0
  },
  
  // Understanding metrics
  conceptClarity: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Attempts
  attempts: [{
    mode: {
      type: String,
      enum: ['visual', 'practice', 'code-explorer']
    },
    timeSpent: Number,
    stepsCompleted: Number,
    totalSteps: Number,
    completedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  lastPracticed: Date,
  masteryLevel: {
    type: String,
    enum: ['not-started', 'learning', 'practicing', 'mastered'],
    default: 'not-started'
  }
}, { _id: true });

// Schema for Aptitude category progress
const aptitudeCategoryProgressSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true
  },
  subcategory: {
    type: String,
    required: true
  },
  
  // Performance metrics
  questionsAttempted: {
    type: Number,
    default: 0
  },
  correctAnswers: {
    type: Number,
    default: 0
  },
  totalTimeSpent: {
    type: Number,
    default: 0
  },
  
  // Calculated fields
  accuracyRate: {
    type: Number,
    default: 0
  },
  averageTimePerQuestion: {
    type: Number,
    default: 0
  },
  
  // Weakness tracking
  weakConcepts: [{
    type: String
  }],
  
  lastPracticed: Date,
  strengthLevel: {
    type: String,
    enum: ['weak', 'average', 'strong', 'expert'],
    default: 'weak'
  }
}, { _id: true });

// Schema for Aptitude test attempts
const aptitudeTestAttemptSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true
  },
  subcategory: String,
  
  questions: [{
    questionId: String,
    question: String,
    options: [String],
    correctAnswer: Number,
    userAnswer: Number,
    isCorrect: Boolean,
    timeSpent: Number,
    explanation: String,
    shortcutMethod: String
  }],
  
  totalQuestions: Number,
  correctCount: Number,
  score: Number,
  percentage: Number,
  totalTimeSpent: Number,
  averageTimePerQuestion: Number,
  
  passed: {
    type: Boolean,
    default: false
  },
  
  completedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

// Main Placement Progress Schema
const placementProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Target settings
  targetCompanies: [{
    type: String
  }],
  targetRole: {
    type: String,
    default: ''
  },
  dailyStudyHours: {
    type: Number,
    default: 2
  },
  targetDate: Date,
  
  // DSA Progress
  dsaProgress: [dsaTopicProgressSchema],
  dsaOverallScore: {
    type: Number,
    default: 0
  },
  dsaTopicsCompleted: {
    type: Number,
    default: 0
  },
  dsaTotalPracticeTime: {
    type: Number,
    default: 0
  },
  
  // Aptitude Progress
  aptitudeProgress: [aptitudeCategoryProgressSchema],
  aptitudeTests: [aptitudeTestAttemptSchema],
  aptitudeOverallScore: {
    type: Number,
    default: 0
  },
  aptitudeTestsTaken: {
    type: Number,
    default: 0
  },
  
  // Interview Readiness (calculated)
  interviewReadinessScore: {
    type: Number,
    default: 0
  },
  
  // Streaks & Activity
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  lastActiveDate: Date,
  
  // Weak areas (AI-detected)
  weakDSATopics: [{
    type: String
  }],
  weakAptitudeCategories: [{
    type: String
  }],
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Pre-save middleware to update timestamps and calculated fields
placementProgressSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Calculate DSA overall score
  if (this.dsaProgress.length > 0) {
    const totalClarity = this.dsaProgress.reduce((sum, topic) => sum + topic.conceptClarity, 0);
    this.dsaOverallScore = Math.round(totalClarity / this.dsaProgress.length);
    this.dsaTopicsCompleted = this.dsaProgress.filter(t => t.masteryLevel === 'mastered').length;
  }
  
  // Calculate Aptitude overall score
  if (this.aptitudeProgress.length > 0) {
    const totalAccuracy = this.aptitudeProgress.reduce((sum, cat) => sum + cat.accuracyRate, 0);
    this.aptitudeOverallScore = Math.round(totalAccuracy / this.aptitudeProgress.length);
  }
  
  // Calculate Interview Readiness Score (weighted average)
  this.interviewReadinessScore = Math.round(
    (this.dsaOverallScore * 0.6) + (this.aptitudeOverallScore * 0.4)
  );
  
  next();
});

// Static methods
placementProgressSchema.statics.getOrCreateProgress = async function(userId) {
  let progress = await this.findOne({ userId });
  if (!progress) {
    progress = new this({ userId });
    await progress.save();
  }
  return progress;
};

placementProgressSchema.statics.updateDSAProgress = async function(userId, topicData) {
  const progress = await this.getOrCreateProgress(userId);
  
  const existingTopic = progress.dsaProgress.find(t => t.topicId === topicData.topicId);
  
  if (existingTopic) {
    // Update existing topic
    existingTopic.attempts.push({
      mode: topicData.mode,
      timeSpent: topicData.timeSpent,
      stepsCompleted: topicData.stepsCompleted,
      totalSteps: topicData.totalSteps
    });
    existingTopic.lastPracticed = new Date();
    
    // Update mastery based on completions
    if (topicData.mode === 'visual') {
      existingTopic.visualLearnsCompleted += 1;
    } else if (topicData.mode === 'practice') {
      existingTopic.practiceProblemsCompleted += 1;
    }
    
    // Calculate concept clarity
    const completionRate = topicData.stepsCompleted / topicData.totalSteps;
    existingTopic.conceptClarity = Math.min(100, existingTopic.conceptClarity + Math.round(completionRate * 20));
    
    // Update mastery level
    if (existingTopic.conceptClarity >= 80 && existingTopic.practiceProblemsCompleted >= 3) {
      existingTopic.masteryLevel = 'mastered';
    } else if (existingTopic.conceptClarity >= 50) {
      existingTopic.masteryLevel = 'practicing';
    } else if (existingTopic.conceptClarity > 0) {
      existingTopic.masteryLevel = 'learning';
    }
  } else {
    // Add new topic
    progress.dsaProgress.push({
      topicId: topicData.topicId,
      topicName: topicData.topicName,
      category: topicData.category,
      visualLearnsCompleted: topicData.mode === 'visual' ? 1 : 0,
      practiceProblemsCompleted: topicData.mode === 'practice' ? 1 : 0,
      conceptClarity: Math.round((topicData.stepsCompleted / topicData.totalSteps) * 20),
      attempts: [{
        mode: topicData.mode,
        timeSpent: topicData.timeSpent,
        stepsCompleted: topicData.stepsCompleted,
        totalSteps: topicData.totalSteps
      }],
      lastPracticed: new Date(),
      masteryLevel: 'learning'
    });
  }
  
  // Update streak
  const today = new Date().toDateString();
  const lastActive = progress.lastActiveDate ? progress.lastActiveDate.toDateString() : null;
  
  if (lastActive !== today) {
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (lastActive === yesterday) {
      progress.currentStreak += 1;
      progress.longestStreak = Math.max(progress.longestStreak, progress.currentStreak);
    } else if (lastActive !== today) {
      progress.currentStreak = 1;
    }
    progress.lastActiveDate = new Date();
  }
  
  await progress.save();
  return progress;
};

placementProgressSchema.statics.submitAptitudeTest = async function(userId, testData) {
  const progress = await this.getOrCreateProgress(userId);
  
  // Calculate test results
  const correctCount = testData.answers.filter(a => a.isCorrect).length;
  const percentage = Math.round((correctCount / testData.answers.length) * 100);
  
  // Add test attempt
  progress.aptitudeTests.push({
    category: testData.category,
    subcategory: testData.subcategory,
    questions: testData.answers,
    totalQuestions: testData.answers.length,
    correctCount,
    score: correctCount,
    percentage,
    totalTimeSpent: testData.totalTimeSpent,
    averageTimePerQuestion: Math.round(testData.totalTimeSpent / testData.answers.length),
    passed: percentage >= 70
  });
  
  progress.aptitudeTestsTaken += 1;
  
  // Update category progress
  const categoryKey = `${testData.category}-${testData.subcategory}`;
  const existingCategory = progress.aptitudeProgress.find(
    c => c.category === testData.category && c.subcategory === testData.subcategory
  );
  
  if (existingCategory) {
    existingCategory.questionsAttempted += testData.answers.length;
    existingCategory.correctAnswers += correctCount;
    existingCategory.totalTimeSpent += testData.totalTimeSpent;
    existingCategory.accuracyRate = Math.round(
      (existingCategory.correctAnswers / existingCategory.questionsAttempted) * 100
    );
    existingCategory.averageTimePerQuestion = Math.round(
      existingCategory.totalTimeSpent / existingCategory.questionsAttempted
    );
    existingCategory.lastPracticed = new Date();
    
    // Update strength level
    if (existingCategory.accuracyRate >= 90) {
      existingCategory.strengthLevel = 'expert';
    } else if (existingCategory.accuracyRate >= 70) {
      existingCategory.strengthLevel = 'strong';
    } else if (existingCategory.accuracyRate >= 50) {
      existingCategory.strengthLevel = 'average';
    }
  } else {
    progress.aptitudeProgress.push({
      category: testData.category,
      subcategory: testData.subcategory,
      questionsAttempted: testData.answers.length,
      correctAnswers: correctCount,
      totalTimeSpent: testData.totalTimeSpent,
      accuracyRate: percentage,
      averageTimePerQuestion: Math.round(testData.totalTimeSpent / testData.answers.length),
      lastPracticed: new Date(),
      strengthLevel: percentage >= 70 ? 'strong' : percentage >= 50 ? 'average' : 'weak'
    });
  }
  
  // Update streak
  const today = new Date().toDateString();
  const lastActive = progress.lastActiveDate ? progress.lastActiveDate.toDateString() : null;
  
  if (lastActive !== today) {
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (lastActive === yesterday) {
      progress.currentStreak += 1;
      progress.longestStreak = Math.max(progress.longestStreak, progress.currentStreak);
    } else {
      progress.currentStreak = 1;
    }
    progress.lastActiveDate = new Date();
  }
  
  await progress.save();
  
  return {
    testId: progress.aptitudeTests[progress.aptitudeTests.length - 1]._id,
    correctCount,
    totalQuestions: testData.answers.length,
    percentage,
    passed: percentage >= 70
  };
};

const PlacementProgress = mongoose.model('PlacementProgress', placementProgressSchema);

export default PlacementProgress;
