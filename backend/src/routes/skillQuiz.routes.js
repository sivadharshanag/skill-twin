import express from 'express';
import { authenticate } from '../middleware/auth.js';
import SkillQuizAttempt from '../models/SkillQuizAttempt.model.js';
import User from '../models/User.model.js';
import geminiService from '../services/gemini.service.js';

const router = express.Router();

/**
 * Generate AI-powered quiz questions for a skill or course topic
 * POST /api/skill-quiz/generate
 */
router.post('/generate', authenticate, async (req, res) => {
  try {
    const {
      skillName,
      courseId,
      courseName,
      weekNumber,
      weekTopic,
      taskId,
      questionCount = 5,
      difficulty
    } = req.body;

    if (!skillName) {
      return res.status(400).json({ 
        success: false, 
        error: 'Skill name is required' 
      });
    }

    // Get user's experience level
    const user = await User.findById(req.user.userId);
    const experienceLevel = user?.onboarding?.experienceLevel || 'beginner';
    
    // Determine difficulty based on experience if not specified
    const quizDifficulty = difficulty || 
      (experienceLevel === 'advanced' ? 'hard' : 
       experienceLevel === 'intermediate' ? 'medium' : 'easy');

    // Count previous attempts for this skill
    const previousAttempts = await SkillQuizAttempt.countDocuments({
      userId: req.user.userId,
      skillName,
      status: 'completed'
    });

    // Build context for AI
    const topicContext = weekTopic 
      ? `${skillName} - specifically about "${weekTopic}"`
      : skillName;

    const courseContext = courseName 
      ? ` (from the course "${courseName}", week ${weekNumber})`
      : '';

    // Generate quiz questions using Gemini AI
    const prompt = `Generate exactly ${questionCount} quiz questions about ${topicContext}${courseContext}.

The learner is at ${experienceLevel} level and has attempted ${previousAttempts} quizzes on this topic before.
Difficulty level: ${quizDifficulty}

IMPORTANT: Return a valid JSON array with exactly this structure:
[
  {
    "question": "Clear, specific question text",
    "type": "multiple-choice",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct",
    "difficulty": "${quizDifficulty}"
  }
]

Requirements:
- Each question must have exactly 4 options
- correctAnswer is the 0-based index of the correct option (0, 1, 2, or 3)
- Mix question types: conceptual understanding, practical application, and real-world scenarios
- Questions should be progressively challenging
- Explanations should be educational and helpful
- For ${experienceLevel} level: ${
  experienceLevel === 'beginner' 
    ? 'focus on fundamentals, definitions, and basic concepts'
    : experienceLevel === 'intermediate'
    ? 'include practical scenarios, common patterns, and trade-offs'
    : 'include advanced concepts, edge cases, and optimization strategies'
}

Return ONLY the JSON array, no markdown formatting or additional text.`;

    console.log(`🎯 Generating ${questionCount} quiz questions for: ${topicContext}`);
    
    let aiResponse;
    let questions;
    
    try {
      aiResponse = await geminiService.generateContent(prompt);
      
      // Parse AI response
      // Clean the response - remove markdown code blocks if present
      let cleanedResponse = aiResponse.trim();
      if (cleanedResponse.startsWith('```json')) {
        cleanedResponse = cleanedResponse.slice(7);
      }
      if (cleanedResponse.startsWith('```')) {
        cleanedResponse = cleanedResponse.slice(3);
      }
      if (cleanedResponse.endsWith('```')) {
        cleanedResponse = cleanedResponse.slice(0, -3);
      }
      cleanedResponse = cleanedResponse.trim();
      
      questions = JSON.parse(cleanedResponse);
      
      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error('Invalid questions format');
      }
      
      console.log(`✅ AI generated ${questions.length} questions`);
    } catch (aiError) {
      console.warn('⚠️ AI quiz generation failed, using fallback:', aiError.message);
      // Use fallback questions when AI fails
      questions = generateFallbackQuestions(skillName, quizDifficulty, questionCount);
    }

    // Validate and sanitize questions
    const validatedQuestions = questions.slice(0, questionCount).map((q, index) => ({
      question: q.question || `Question ${index + 1} about ${skillName}`,
      type: q.type || 'multiple-choice',
      options: Array.isArray(q.options) && q.options.length >= 4 
        ? q.options.slice(0, 4)
        : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: typeof q.correctAnswer === 'number' && q.correctAnswer >= 0 && q.correctAnswer <= 3
        ? q.correctAnswer
        : 0,
      explanation: q.explanation || 'Review this topic for better understanding.',
      difficulty: q.difficulty || quizDifficulty,
      userAnswer: null,
      isCorrect: false,
      timeSpent: 0
    }));

    // Create quiz attempt record
    const quizAttempt = new SkillQuizAttempt({
      userId: req.user.userId,
      skillName,
      courseId: courseId || null,
      courseName: courseName || null,
      weekNumber: weekNumber || null,
      weekTopic: weekTopic || null,
      taskId: taskId || null,
      questions: validatedQuestions,
      totalQuestions: validatedQuestions.length,
      experienceLevel,
      attemptNumber: previousAttempts + 1,
      status: 'in-progress'
    });

    await quizAttempt.save();

    console.log(`✅ Quiz generated: ${validatedQuestions.length} questions, attempt #${previousAttempts + 1}`);

    // Return questions with their MongoDB-generated _id values from the saved document
    res.json({
      success: true,
      data: {
        attemptId: quizAttempt._id,
        skillName,
        courseName,
        weekTopic,
        questions: quizAttempt.questions.map(q => ({
          _id: q._id.toString(),  // Use the saved document's questions with proper _id
          question: q.question,
          type: q.type,
          options: q.options,
          difficulty: q.difficulty
          // Don't send correctAnswer to client
        })),
        totalQuestions: quizAttempt.questions.length,
        attemptNumber: previousAttempts + 1,
        experienceLevel,
        difficulty: quizDifficulty
      }
    });

  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate quiz',
      message: error.message 
    });
  }
});

/**
 * Submit answer for a single question
 * POST /api/skill-quiz/answer
 */
router.post('/answer', authenticate, async (req, res) => {
  try {
    const { attemptId, questionId, answer, timeSpent } = req.body;

    const attempt = await SkillQuizAttempt.findOne({
      _id: attemptId,
      userId: req.user.userId,
      status: 'in-progress'
    });

    if (!attempt) {
      return res.status(404).json({ 
        success: false, 
        error: 'Quiz attempt not found or already completed' 
      });
    }

    // Find the question
    const question = attempt.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ 
        success: false, 
        error: 'Question not found' 
      });
    }

    // Update question with answer
    question.userAnswer = answer;
    question.isCorrect = answer === question.correctAnswer;
    question.timeSpent = timeSpent || 0;

    await attempt.save();

    res.json({
      success: true,
      data: {
        isCorrect: question.isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation
      }
    });

  } catch (error) {
    console.error('Error submitting answer:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to submit answer',
      message: error.message 
    });
  }
});

/**
 * Submit complete quiz and get results
 * POST /api/skill-quiz/submit
 */
router.post('/submit', authenticate, async (req, res) => {
  try {
    const { attemptId, answers, totalTimeSpent } = req.body;

    const attempt = await SkillQuizAttempt.findOne({
      _id: attemptId,
      userId: req.user.userId
    });

    if (!attempt) {
      return res.status(404).json({ 
        success: false, 
        error: 'Quiz attempt not found' 
      });
    }

    // Update all answers if provided in batch
    if (answers && Array.isArray(answers)) {
      answers.forEach(({ questionId, answer, timeSpent }) => {
        const question = attempt.questions.id(questionId);
        if (question) {
          question.userAnswer = answer;
          question.isCorrect = answer === question.correctAnswer;
          question.timeSpent = timeSpent || 0;
        }
      });
    }

    // Calculate final score
    attempt.calculateScore();
    attempt.status = 'completed';
    attempt.completedAt = new Date();
    if (totalTimeSpent) {
      attempt.totalTimeSpent = totalTimeSpent;
    }

    // Generate AI feedback
    const correctQuestions = attempt.questions.filter(q => q.isCorrect);
    const incorrectQuestions = attempt.questions.filter(q => !q.isCorrect);

    try {
      const feedbackPrompt = `A student just completed a quiz on "${attempt.skillName}".
Results: ${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%)
Time spent: ${Math.round(attempt.totalTimeSpent / 1000)} seconds
Experience level: ${attempt.experienceLevel}

Questions they got wrong:
${incorrectQuestions.map(q => `- ${q.question}`).join('\n') || 'None - perfect score!'}

Questions they got right:
${correctQuestions.map(q => `- ${q.question}`).join('\n')}

Provide brief, encouraging feedback in this JSON format:
{
  "summary": "One sentence summary of performance",
  "strengths": ["strength 1", "strength 2"],
  "areasToImprove": ["area 1", "area 2"],
  "recommendedTopics": ["topic to review 1"],
  "encouragement": "Brief motivational message"
}

Return ONLY valid JSON, no markdown.`;

      const feedbackResponse = await geminiService.generateContent(feedbackPrompt);
      let feedback;
      try {
        let cleanedFeedback = feedbackResponse.trim();
        if (cleanedFeedback.startsWith('```json')) cleanedFeedback = cleanedFeedback.slice(7);
        if (cleanedFeedback.startsWith('```')) cleanedFeedback = cleanedFeedback.slice(3);
        if (cleanedFeedback.endsWith('```')) cleanedFeedback = cleanedFeedback.slice(0, -3);
        feedback = JSON.parse(cleanedFeedback.trim());
        attempt.aiFeedback = feedback;
      } catch (e) {
        console.error('Failed to parse AI feedback:', e);
      }
    } catch (feedbackError) {
      console.error('Error generating feedback:', feedbackError);
    }

    await attempt.save();

    console.log(`✅ Quiz completed: ${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%)`);

    res.json({
      success: true,
      data: {
        attemptId: attempt._id,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        percentage: attempt.percentage,
        passed: attempt.passed,
        totalTimeSpent: attempt.totalTimeSpent,
        averageTimePerQuestion: attempt.averageTimePerQuestion,
        aiFeedback: attempt.aiFeedback,
        questions: attempt.questions.map(q => ({
          _id: q._id,
          question: q.question,
          options: q.options,
          userAnswer: q.userAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect: q.isCorrect,
          explanation: q.explanation,
          timeSpent: q.timeSpent
        })),
        attemptNumber: attempt.attemptNumber
      }
    });

  } catch (error) {
    console.error('Error submitting quiz:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to submit quiz',
      message: error.message 
    });
  }
});

/**
 * Get quiz attempt history for a skill
 * GET /api/skill-quiz/history/:skillName
 */
router.get('/history/:skillName', authenticate, async (req, res) => {
  try {
    const { skillName } = req.params;
    const { limit = 10, courseId, weekNumber } = req.query;

    const query = {
      userId: req.user.userId,
      skillName: decodeURIComponent(skillName),
      status: 'completed'
    };

    if (courseId) query.courseId = courseId;
    if (weekNumber) query.weekNumber = parseInt(weekNumber);

    const attempts = await SkillQuizAttempt.find(query)
      .sort({ completedAt: -1 })
      .limit(parseInt(limit))
      .select('score totalQuestions percentage passed totalTimeSpent completedAt attemptNumber aiFeedback')
      .lean();

    // Get best attempt
    const bestAttempt = await SkillQuizAttempt.getBestAttempt(req.user.userId, decodeURIComponent(skillName));

    res.json({
      success: true,
      data: {
        attempts,
        totalAttempts: attempts.length,
        bestScore: bestAttempt?.percentage || 0,
        bestAttemptId: bestAttempt?._id || null
      }
    });

  } catch (error) {
    console.error('Error fetching quiz history:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch quiz history',
      message: error.message 
    });
  }
});

/**
 * Get a specific quiz attempt details
 * GET /api/skill-quiz/attempt/:attemptId
 */
router.get('/attempt/:attemptId', authenticate, async (req, res) => {
  try {
    const { attemptId } = req.params;

    const attempt = await SkillQuizAttempt.findOne({
      _id: attemptId,
      userId: req.user.userId
    }).lean();

    if (!attempt) {
      return res.status(404).json({ 
        success: false, 
        error: 'Quiz attempt not found' 
      });
    }

    res.json({
      success: true,
      data: attempt
    });

  } catch (error) {
    console.error('Error fetching quiz attempt:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch quiz attempt',
      message: error.message 
    });
  }
});

/**
 * Get quiz stats for user dashboard
 * GET /api/skill-quiz/stats
 */
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;

    const stats = await SkillQuizAttempt.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), status: 'completed' } },
      {
        $group: {
          _id: null,
          totalQuizzes: { $sum: 1 },
          totalQuestions: { $sum: '$totalQuestions' },
          totalCorrect: { $sum: '$score' },
          avgPercentage: { $avg: '$percentage' },
          totalTimeSpent: { $sum: '$totalTimeSpent' },
          passedCount: { $sum: { $cond: ['$passed', 1, 0] } }
        }
      }
    ]);

    // Get unique skills practiced
    const skillsCount = await SkillQuizAttempt.distinct('skillName', {
      userId,
      status: 'completed'
    });

    // Recent activity
    const recentAttempts = await SkillQuizAttempt.find({
      userId,
      status: 'completed'
    })
      .sort({ completedAt: -1 })
      .limit(5)
      .select('skillName score totalQuestions percentage passed completedAt')
      .lean();

    const aggregatedStats = stats[0] || {
      totalQuizzes: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      avgPercentage: 0,
      totalTimeSpent: 0,
      passedCount: 0
    };

    res.json({
      success: true,
      data: {
        ...aggregatedStats,
        avgPercentage: Math.round(aggregatedStats.avgPercentage || 0),
        skillsPracticed: skillsCount.length,
        passRate: aggregatedStats.totalQuizzes > 0 
          ? Math.round((aggregatedStats.passedCount / aggregatedStats.totalQuizzes) * 100)
          : 0,
        recentAttempts
      }
    });

  } catch (error) {
    console.error('Error fetching quiz stats:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch quiz stats',
      message: error.message 
    });
  }
});

// Fallback question generator with skill-specific questions
function generateFallbackQuestions(skillName, difficulty, count) {
  const skillLower = skillName.toLowerCase();
  
  // Skill-specific question banks
  const questionBanks = {
    python: [
      { question: 'What is the correct syntax to create a list in Python?', options: ['list = []', 'list = {}', 'list = ()', 'list = <>'], correctAnswer: 0, explanation: 'Square brackets [] are used to create lists in Python.' },
      { question: 'Which keyword is used to define a function in Python?', options: ['def', 'function', 'func', 'define'], correctAnswer: 0, explanation: 'The "def" keyword is used to define functions in Python.' },
      { question: 'What does the len() function do in Python?', options: ['Returns the length of an object', 'Creates a new list', 'Converts to string', 'Sorts a list'], correctAnswer: 0, explanation: 'len() returns the number of items in an object.' },
      { question: 'Which data type is immutable in Python?', options: ['Tuple', 'List', 'Dictionary', 'Set'], correctAnswer: 0, explanation: 'Tuples are immutable - their values cannot be changed after creation.' },
      { question: 'What is the output of print(type([]))?', options: ["<class 'list'>", "<class 'tuple'>", "<class 'dict'>", "<class 'set'>"], correctAnswer: 0, explanation: '[] creates an empty list, so type() returns list.' }
    ],
    sql: [
      { question: 'Which SQL keyword is used to retrieve data from a database?', options: ['SELECT', 'GET', 'FETCH', 'RETRIEVE'], correctAnswer: 0, explanation: 'SELECT is the standard SQL command for retrieving data.' },
      { question: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Query Language', 'Standard Query Logic', 'System Query Language'], correctAnswer: 0, explanation: 'SQL stands for Structured Query Language.' },
      { question: 'Which clause is used to filter results in SQL?', options: ['WHERE', 'FILTER', 'HAVING', 'LIMIT'], correctAnswer: 0, explanation: 'WHERE clause filters rows based on conditions.' },
      { question: 'What keyword is used to sort query results?', options: ['ORDER BY', 'SORT BY', 'ARRANGE', 'GROUP BY'], correctAnswer: 0, explanation: 'ORDER BY sorts the result set by specified columns.' },
      { question: 'Which join returns all rows when there is a match in either table?', options: ['FULL OUTER JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN'], correctAnswer: 0, explanation: 'FULL OUTER JOIN returns all rows from both tables.' }
    ],
    'data analysis': [
      { question: 'What is the main purpose of data cleaning?', options: ['Remove errors and inconsistencies', 'Add more data', 'Create visualizations', 'Build models'], correctAnswer: 0, explanation: 'Data cleaning ensures data quality by removing errors.' },
      { question: 'Which measure represents the middle value in a dataset?', options: ['Median', 'Mean', 'Mode', 'Range'], correctAnswer: 0, explanation: 'Median is the middle value when data is sorted.' },
      { question: 'What type of chart is best for showing trends over time?', options: ['Line chart', 'Pie chart', 'Bar chart', 'Scatter plot'], correctAnswer: 0, explanation: 'Line charts effectively show data changes over time.' },
      { question: 'What is an outlier in data analysis?', options: ['A data point significantly different from others', 'The most common value', 'Missing data', 'Duplicate data'], correctAnswer: 0, explanation: 'Outliers are values that differ significantly from other observations.' },
      { question: 'What does correlation measure?', options: ['Relationship between variables', 'Average of data', 'Data distribution', 'Data size'], correctAnswer: 0, explanation: 'Correlation measures the strength of relationship between variables.' }
    ],
    javascript: [
      { question: 'Which keyword declares a block-scoped variable?', options: ['let', 'var', 'const', 'define'], correctAnswer: 0, explanation: 'let declares block-scoped variables that can be reassigned.' },
      { question: 'What is the correct way to create an array in JavaScript?', options: ['const arr = []', 'const arr = {}', 'const arr = ()', 'const arr = <>'], correctAnswer: 0, explanation: 'Arrays are created using square brackets [].' },
      { question: 'What does === compare in JavaScript?', options: ['Value and type', 'Only value', 'Only type', 'Reference'], correctAnswer: 0, explanation: '=== performs strict equality checking both value and type.' },
      { question: 'Which method adds an element to the end of an array?', options: ['push()', 'pop()', 'shift()', 'unshift()'], correctAnswer: 0, explanation: 'push() adds elements to the end of an array.' },
      { question: 'What is a closure in JavaScript?', options: ['Function with access to outer scope', 'A type of loop', 'Error handling', 'Array method'], correctAnswer: 0, explanation: 'Closures allow functions to access variables from enclosing scope.' }
    ],
    react: [
      { question: 'What hook is used to manage state in React functional components?', options: ['useState', 'useEffect', 'useContext', 'useReducer'], correctAnswer: 0, explanation: 'useState is the primary hook for state management.' },
      { question: 'What is JSX in React?', options: ['JavaScript XML syntax extension', 'JSON extension', 'Java syntax', 'jQuery extension'], correctAnswer: 0, explanation: 'JSX allows writing HTML-like syntax in JavaScript.' },
      { question: 'Which hook is used for side effects in React?', options: ['useEffect', 'useState', 'useMemo', 'useRef'], correctAnswer: 0, explanation: 'useEffect handles side effects like data fetching.' },
      { question: 'What are props in React?', options: ['Data passed from parent to child', 'Component state', 'CSS styles', 'Event handlers'], correctAnswer: 0, explanation: 'Props are read-only data passed to child components.' },
      { question: 'What triggers a re-render in React?', options: ['State or props change', 'CSS change', 'Variable change', 'Function call'], correctAnswer: 0, explanation: 'Components re-render when state or props change.' }
    ],
    excel: [
      { question: 'What function calculates the average of a range?', options: ['AVERAGE', 'SUM', 'COUNT', 'MEDIAN'], correctAnswer: 0, explanation: 'AVERAGE calculates the arithmetic mean of values.' },
      { question: 'Which function looks up values in a vertical table?', options: ['VLOOKUP', 'HLOOKUP', 'INDEX', 'MATCH'], correctAnswer: 0, explanation: 'VLOOKUP searches vertically in the first column.' },
      { question: 'What does a pivot table do?', options: ['Summarizes and analyzes data', 'Formats cells', 'Creates charts', 'Sorts data'], correctAnswer: 0, explanation: 'Pivot tables summarize large datasets dynamically.' },
      { question: 'Which symbol locks a cell reference in formulas?', options: ['$', '#', '@', '&'], correctAnswer: 0, explanation: 'The $ symbol creates absolute cell references.' },
      { question: 'What function counts non-empty cells?', options: ['COUNTA', 'COUNT', 'COUNTIF', 'SUM'], correctAnswer: 0, explanation: 'COUNTA counts cells that are not empty.' }
    ]
  };

  // Generic questions as fallback
  const genericQuestions = [
    { question: `What is a key concept in ${skillName}?`, options: ['Fundamental principle', 'Common pattern', 'Best practice', 'Standard approach'], correctAnswer: 0, explanation: `Understanding fundamental principles is essential for mastering ${skillName}.` },
    { question: `Which approach is recommended when working with ${skillName}?`, options: ['Follow best practices', 'Use shortcuts', 'Skip documentation', 'Avoid testing'], correctAnswer: 0, explanation: 'Following best practices ensures maintainable and reliable solutions.' },
    { question: `What should you prioritize when learning ${skillName}?`, options: ['Understanding concepts', 'Memorizing syntax', 'Copying code', 'Speed over quality'], correctAnswer: 0, explanation: 'Understanding concepts helps you apply knowledge in various situations.' },
    { question: `How can you improve your ${skillName} skills?`, options: ['Practice regularly', 'Read once', 'Avoid challenges', 'Skip fundamentals'], correctAnswer: 0, explanation: 'Regular practice is the key to mastering any skill.' },
    { question: `What is important for problem-solving in ${skillName}?`, options: ['Systematic approach', 'Random attempts', 'Ignoring errors', 'Guessing'], correctAnswer: 0, explanation: 'A systematic approach helps identify and solve problems efficiently.' }
  ];

  // Find matching skill bank
  let selectedQuestions = genericQuestions;
  for (const [key, bank] of Object.entries(questionBanks)) {
    if (skillLower.includes(key)) {
      selectedQuestions = bank;
      break;
    }
  }

  // Shuffle and return requested count
  const shuffled = [...selectedQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(t => ({
    ...t,
    type: 'multiple-choice',
    difficulty
  }));
}

// Import mongoose for aggregation
import mongoose from 'mongoose';

export default router;
