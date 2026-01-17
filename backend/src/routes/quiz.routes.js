import express from 'express';
import { Quiz, QuizAttempt } from '../models/Quiz.model.js';
import Course from '../models/Course.model.js';
import CourseEnrollment from '../models/CourseEnrollment.model.js';
import User from '../models/User.model.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/quizzes/course/:courseId
 * @desc    Get all quizzes for a course
 * @access  Private
 */
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ 
      courseId: req.params.courseId,
      isActive: true 
    }).select('-questions.correctAnswer -questions.options.isCorrect'); // Hide answers
    
    // Get user's attempts for these quizzes
    const quizIds = quizzes.map(q => q._id);
    const attempts = await QuizAttempt.find({
      userId: req.user.userId,
      quizId: { $in: quizIds }
    });
    
    // Combine quiz data with attempt data
    const quizzesWithAttempts = quizzes.map(quiz => ({
      ...quiz.toObject(),
      attempts: attempts.filter(a => a.quizId.toString() === quiz._id.toString()),
      bestScore: Math.max(...attempts.filter(a => a.quizId.toString() === quiz._id.toString()).map(a => a.percentage), 0),
      attemptCount: attempts.filter(a => a.quizId.toString() === quiz._id.toString()).length
    }));
    
    res.json({
      success: true,
      data: quizzesWithAttempts
    });
  } catch (error) {
    console.error('Error fetching quizzes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/quizzes/:quizId
 * @desc    Get quiz by ID (for taking quiz)
 * @access  Private
 */
router.get('/:quizId', auth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId)
      .select('-questions.correctAnswer -questions.options.isCorrect'); // Hide answers
    
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }
    
    // Check if user is enrolled in the course
    const enrollment = await CourseEnrollment.findOne({
      userId: req.user.userId,
      courseId: quiz.courseId
    });
    
    if (!enrollment) {
      return res.status(403).json({ 
        success: false, 
        message: 'Must be enrolled in course to access quiz' 
      });
    }
    
    res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/quizzes/:quizId/start
 * @desc    Start a quiz attempt
 * @access  Private
 */
router.post('/:quizId/start', auth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }
    
    // Count previous attempts
    const attemptCount = await QuizAttempt.countDocuments({
      userId: req.user.userId,
      quizId: quiz._id
    });
    
    res.json({
      success: true,
      data: {
        quizId: quiz._id,
        attemptNumber: attemptCount + 1,
        startedAt: new Date(),
        totalQuestions: quiz.questions.length,
        timeLimit: quiz.timeLimit
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/quizzes/:quizId/submit
 * @desc    Submit quiz answers with timing data (KEY INTELLIGENCE FEATURE)
 * @access  Private
 */
router.post('/:quizId/submit', auth, async (req, res) => {
  try {
    const { answers, totalTimeSpent } = req.body;
    // answers: [{ questionId, answer, timeSpent }]
    
    const quiz = await Quiz.findById(req.params.quizId);
    
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }
    
    // Grade the quiz and analyze timing
    let correctCount = 0;
    let totalPoints = 0;
    let earnedPoints = 0;
    
    const gradedAnswers = answers.map(userAnswer => {
      const question = quiz.questions.id(userAnswer.questionId);
      
      if (!question) {
        return { ...userAnswer, isCorrect: false, confidence: 'low' };
      }
      
      totalPoints += question.points;
      
      // Check if answer is correct
      let isCorrect = false;
      
      if (question.type === 'multiple-choice') {
        const correctOption = question.options.find(opt => opt.isCorrect);
        isCorrect = correctOption && correctOption.text === userAnswer.answer;
      } else {
        isCorrect = question.correctAnswer === userAnswer.answer;
      }
      
      if (isCorrect) {
        correctCount++;
        earnedPoints += question.points;
      }
      
      // Calculate confidence based on time spent
      // Fast + correct = high confidence
      // Slow + correct = low confidence
      // Fast + wrong = guessing
      // Slow + wrong = confused
      
      const timeInSeconds = userAnswer.timeSpent / 1000;
      const timeLimit = question.timeLimit || 60;
      
      let confidence = 'medium';
      
      if (isCorrect) {
        if (timeInSeconds < timeLimit * 0.3) {
          confidence = 'high'; // Fast correct answer
        } else if (timeInSeconds > timeLimit * 0.8) {
          confidence = 'low'; // Slow correct answer (lucky guess or uncertainty)
        }
      } else {
        if (timeInSeconds < timeLimit * 0.3) {
          confidence = 'low'; // Fast wrong = random guess
        } else {
          confidence = 'low'; // Slow wrong = confused
        }
      }
      
      return {
        questionId: userAnswer.questionId,
        answer: userAnswer.answer,
        isCorrect,
        timeSpent: userAnswer.timeSpent,
        confidence
      };
    });
    
    // Calculate scores
    const percentage = Math.round((earnedPoints / totalPoints) * 100);
    const passed = percentage >= quiz.passingScore;
    const averageTimePerQuestion = totalTimeSpent / answers.length;
    
    // Count previous attempts
    const attemptCount = await QuizAttempt.countDocuments({
      userId: req.user.userId,
      quizId: quiz._id
    });
    
    // Create quiz attempt
    const attempt = new QuizAttempt({
      userId: req.user.userId,
      quizId: quiz._id,
      courseId: quiz.courseId,
      answers: gradedAnswers,
      score: earnedPoints,
      percentage,
      passed,
      totalTimeSpent,
      averageTimePerQuestion,
      attemptNumber: attemptCount + 1,
      completedAt: new Date()
    });
    
    // Calculate confidence score using the model method
    attempt.calculateConfidence();
    
    await attempt.save();
    
    // Update enrollment quiz scores
    const enrollment = await CourseEnrollment.findOne({
      userId: req.user.userId,
      courseId: quiz.courseId
    });
    
    if (enrollment) {
      enrollment.quizScores.push({
        quizId: quiz._id,
        score: percentage,
        attemptDate: new Date()
      });
      
      // Recalculate average quiz score
      const avgScore = enrollment.quizScores.reduce((sum, q) => sum + q.score, 0) / enrollment.quizScores.length;
      enrollment.averageQuizScore = Math.round(avgScore);
      
      await enrollment.save();
    }
    
    // Update SkillTwin based on performance (if course has skillTwinImpact)
    const course = await Course.findById(quiz.courseId);
    if (course && course.skillTwinImpact && passed) {
      const user = await User.findById(req.user.userId);
      
      // Apply partial skill impact based on quiz performance
      const impactMultiplier = percentage / 100;
      const skillUpdates = {};
      
      for (const [skill, impact] of Object.entries(course.skillTwinImpact.toObject())) {
        const currentLevel = user.skills?.[skill] || 0;
        const skillIncrease = Math.round(impact * impactMultiplier * 0.2); // 20% of total impact per quiz
        skillUpdates[skill] = currentLevel + skillIncrease;
      }
      
      attempt.skillTwinUpdate = skillUpdates;
      await attempt.save();
      
      // Update user skills
      if (!user.skills) user.skills = {};
      for (const [skill, newLevel] of Object.entries(skillUpdates)) {
        user.skills[skill] = newLevel;
      }
      await user.save();
    }
    
    res.json({
      success: true,
      data: {
        attempt,
        summary: {
          passed,
          score: earnedPoints,
          totalPoints,
          percentage,
          correctCount,
          totalQuestions: quiz.questions.length,
          confidenceScore: attempt.confidenceScore,
          averageTimePerQuestion: Math.round(averageTimePerQuestion / 1000) + 's'
        },
        feedback: passed 
          ? `Great job! You scored ${percentage}% with ${attempt.confidenceScore}% confidence.`
          : `You scored ${percentage}%. Review the material and try again. Confidence: ${attempt.confidenceScore}%`
      }
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit quiz',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/quizzes/attempts/my-attempts
 * @desc    Get user's quiz attempts
 * @access  Private
 */
router.get('/attempts/my-attempts', auth, async (req, res) => {
  try {
    const { courseId } = req.query;
    
    let query = { userId: req.user.userId };
    if (courseId) {
      query.courseId = courseId;
    }
    
    const attempts = await QuizAttempt.find(query)
      .populate('quizId')
      .populate('courseId')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: attempts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/quizzes/attempts/:attemptId
 * @desc    Get detailed quiz attempt results
 * @access  Private
 */
router.get('/attempts/:attemptId', auth, async (req, res) => {
  try {
    const attempt = await QuizAttempt.findOne({
      _id: req.params.attemptId,
      userId: req.user.userId
    }).populate('quizId');
    
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Attempt not found' });
    }
    
    // Get full quiz with correct answers (for review)
    const quiz = await Quiz.findById(attempt.quizId);
    
    res.json({
      success: true,
      data: {
        attempt,
        quiz
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/quizzes/generate-topic
 * @desc    Generate quiz on any custom topic using AI for placement prep
 * @access  Private
 */
router.post('/generate-topic', auth, async (req, res) => {
  try {
    const { topic, difficulty = 'medium', numQuestions = 5 } = req.body;

    if (!topic || topic.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid topic (minimum 3 characters)'
      });
    }

    if (numQuestions < 3 || numQuestions > 20) {
      return res.status(400).json({
        success: false,
        message: 'Number of questions must be between 3 and 20'
      });
    }

    // Import gemini service
    const geminiService = (await import('../services/gemini.service.js')).default;

    // Generate quiz using Gemini
    const questions = await geminiService.generateTopicQuiz(
      topic,
      difficulty,
      numQuestions
    );

    // Create temporary quiz object (don't save to DB - it's ephemeral)
    const tempQuiz = {
      _id: `temp-${Date.now()}`,
      title: `${topic} - ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}`,
      description: `AI-generated quiz on ${topic} for placement preparation`,
      questions: questions.map((q, idx) => ({
        _id: `q-${idx}-${Date.now()}`,
        question: q.question,
        type: 'multiple-choice',
        options: q.options.map(opt => ({ text: opt, isCorrect: false })),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty,
        points: difficulty === 'easy' ? 5 : difficulty === 'hard' ? 15 : 10,
        timeLimit: difficulty === 'easy' ? 60 : difficulty === 'hard' ? 180 : 120
      })),
      passingScore: 60,
      isCustom: true,
      customTopic: topic
    };

    res.json({
      success: true,
      data: tempQuiz
    });
  } catch (error) {
    console.error('Error generating topic quiz:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate quiz'
    });
  }
});

export default router;
