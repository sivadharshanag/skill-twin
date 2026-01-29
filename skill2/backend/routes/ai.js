/**
 * SkillForge AI - AI Integration Routes
 * REST endpoints for LLM API integration
 * Includes: AI Teacher, Tutor, Mentor, Interviewer, Scheduler
 */

const express = require('express');
const router = express.Router();
const AIChatSession = require('../models/AIChatSession');
const Topic = require('../models/Topic');
const User = require('../models/User');
const Role = require('../models/Role');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { createWorker } = require('tesseract.js');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');

// Import AI service (placeholder for actual LLM integration)
const AIService = require('../services/aiService');

const structuredResponseInstruction = `\n\nAlways respond in a structured format using Markdown headings and bullet points. Use clear section titles and keep the response learner-friendly.`;

const aiHelperUploadDir = path.join(__dirname, '..', 'uploads', 'ai-helper');
if (!fs.existsSync(aiHelperUploadDir)) {
  fs.mkdirSync(aiHelperUploadDir, { recursive: true });
}

const aiHelperStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, aiHelperUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `ai-helper-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const aiHelperUpload = multer({
  storage: aiHelperStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp'
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF or image files are allowed'), false);
    }
  }
});

const extractPdfText = async (filePath) => {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return {
    text: data.text || '',
    pageCount: data.numpages || null
  };
};

const extractImageText = async (filePath) => {
  const worker = await createWorker();
  await worker.load();
  await worker.loadLanguage('eng');
  await worker.initialize('eng');
  const { data } = await worker.recognize(filePath);
  await worker.terminate();
  return data.text || '';
};

/**
 * @route   POST /api/ai/teacher/explain
 * @desc    AI Teacher - Explain topic using documentation
 * @access  Private
 */
router.post('/teacher/explain', protect, asyncHandler(async (req, res) => {
  const { topicId, question, sessionId } = req.body;

  const topic = await Topic.findById(topicId);
  if (!topic) {
    throw new ApiError('Topic not found', 404);
  }

  const user = await User.findById(req.user.id);
  const language = user.preferences.preferredLanguage || 'english';

  // Get or create session
  let session;
  if (sessionId) {
    session = await AIChatSession.findById(sessionId);
  }

  if (!session) {
    session = await AIChatSession.create({
      user: req.user.id,
      type: 'teacher',
      context: {
        topic: topicId,
        language,
        additionalContext: topic.documentation.content
      },
      messages: [{
        role: 'system',
        content: `You are an AI Teacher for SkillForge AI. Explain the topic "${topic.title}" using the provided documentation. Respond in ${language}. Be clear, concise, and educational.${structuredResponseInstruction}`
      }]
    });
  }

  // Add user message
  session.addMessage('user', question);

  // Call AI Service
  const aiResponse = await AIService.chat({
    messages: session.messages,
    context: {
      documentation: topic.documentation.content,
      language
    }
  });

  // Add AI response
  session.addMessage('assistant', aiResponse.content, {
    tokensUsed: aiResponse.tokensUsed,
    model: aiResponse.model
  });

  await session.save();

  res.status(200).json({
    success: true,
    data: {
      sessionId: session._id,
      response: aiResponse.content,
      messageCount: session.messages.length
    }
  });
}));

/**
 * @route   POST /api/ai/tutor/generate-test
 * @desc    AI Tutor - Generate test questions from video transcript
 * @access  Private
 */
router.post('/tutor/generate-test', protect, asyncHandler(async (req, res) => {
  const { topicId, questionCount = 5 } = req.body;

  const topic = await Topic.findById(topicId);
  if (!topic) {
    throw new ApiError('Topic not found', 404);
  }

  const user = await User.findById(req.user.id);
  const language = user.preferences.preferredLanguage || 'english';

  // Get video transcript (from cache or fetch)
  let transcript = topic.aiCache?.transcript;

  if (!transcript) {
    // Fetch transcript using YouTube API (placeholder)
    const videoId = topic.videoLinks[language]?.videoId || topic.videoLinks.english?.videoId;
    transcript = await AIService.getVideoTranscript(videoId);

    // Cache transcript
    topic.aiCache = topic.aiCache || {};
    topic.aiCache.transcript = transcript;
    topic.aiCache.lastGenerated = new Date();
    await topic.save();
  }

  // Generate questions using AI
  const questions = await AIService.generateTestQuestions({
    transcript,
    topicTitle: topic.title,
    questionCount,
    language
  });

  res.status(200).json({
    success: true,
    data: {
      topicId: topic._id,
      questions
    }
  });
}));

/**
 * @route   POST /api/ai/tutor/evaluate
 * @desc    AI Tutor - Evaluate test answers
 * @access  Private
 */
router.post('/tutor/evaluate', protect, asyncHandler(async (req, res) => {
  const { topicId, answers, questions } = req.body;

  const user = await User.findById(req.user.id);
  const language = user.preferences.preferredLanguage || 'english';

  // Evaluate answers using AI
  const evaluation = await AIService.evaluateAnswers({
    questions,
    answers,
    language
  });

  res.status(200).json({
    success: true,
    data: evaluation
  });
}));

/**
 * @route   POST /api/ai/tutor/socratic
 * @desc    AI Tutor - Socratic feedback for answers
 * @access  Private
 */
router.post('/tutor/socratic', protect, asyncHandler(async (req, res) => {
  const { question, userAnswer, topicTitle, difficulty } = req.body;

  if (!question || !userAnswer) {
    throw new ApiError('Question and userAnswer are required', 400);
  }

  const user = await User.findById(req.user.id);
  const language = user.preferences.preferredLanguage || 'english';

  const systemPrompt = `You are a Socratic tutor. Use ${language} for all responses.\n\n` +
    `Rules:\n- Do NOT give the final answer directly.\n- Ask 2-4 short guiding questions.\n` +
    `- Provide 1 concise hint after the questions.\n- Keep it friendly and learner-focused.\n` +
    `- If the answer is correct, confirm and ask a deeper follow-up question.\n`;

  const userPrompt = `Topic: ${topicTitle || 'General'}\n` +
    `Difficulty: ${difficulty || 'medium'}\n` +
    `Question: ${question}\n` +
    `Student answer: ${userAnswer}`;

  const aiResponse = await AIService.chat({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    context: { feature: 'ai-tutor-socratic' }
  });

  res.status(200).json({
    success: true,
    data: {
      response: aiResponse.content
    }
  });
}));

/**
 * @route   POST /api/ai/tutor/code-critique
 * @desc    AI Tutor - Code critique and improvement suggestions
 * @access  Private
 */
router.post('/tutor/code-critique', protect, asyncHandler(async (req, res) => {
  const { code, language: codeLanguage, task, goals } = req.body;

  if (!code) {
    throw new ApiError('Code is required', 400);
  }

  const user = await User.findById(req.user.id);
  const responseLanguage = user.preferences.preferredLanguage || 'english';

  const systemPrompt = `You are a senior code reviewer. Respond in ${responseLanguage}.\n` +
    `Provide structured feedback with headings:\n` +
    `1) Summary\n2) Issues\n3) Improvements\n4) Improved Snippet (if applicable).\n` +
    `Keep it concise and actionable.`;

  const userPrompt = `Language: ${codeLanguage || 'unspecified'}\n` +
    `Task: ${task || 'No task provided'}\n` +
    `Goals: ${goals || 'No goals provided'}\n\n` +
    `Code:\n${code}`;

  const aiResponse = await AIService.chat({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    context: { feature: 'ai-tutor-code-critique' }
  });

  res.status(200).json({
    success: true,
    data: {
      response: aiResponse.content
    }
  });
}));

/**
 * @route   POST /api/ai/mentor/chat
 * @desc    AI Mentor - Doubt clearing chat
 * @access  Private
 */
router.post('/mentor/chat', protect, asyncHandler(async (req, res) => {
  const { message, sessionId, context } = req.body;

  const user = await User.findById(req.user.id)
    .populate('preferences.targetRole');

  const language = user.preferences.preferredLanguage || 'english';

  // Get or create session
  let session;
  if (sessionId) {
    session = await AIChatSession.findById(sessionId);
  }

  if (!session) {
    let systemPrompt;
    let additionalContext = context;

    // If launched from a roadmap topic, tailor mentor to topic/documentation
    if (context && typeof context === 'object' && context.mode === 'topic') {
      let topicTitle = context.title;
      let documentation = context.documentation;
      if (context.topicId && (!topicTitle || !documentation)) {
        const t = await Topic.findById(context.topicId);
        if (t) {
          topicTitle = topicTitle || t.title;
          documentation = documentation || (t.documentation?.content || t.documentation || '');
        }
      }

      systemPrompt = `You are an AI Mentor for SkillForge AI. Help the student understand the topic "${topicTitle || 'Unknown Topic'}" using the provided documentation.
Student Profile:
- Name: ${user.name}
- Target Role: ${user.preferences.targetRole?.name || 'Not specified'}
- Skill Level: ${user.preferences.skillLevel}

Documentation:
${documentation || 'No documentation provided.'}

Respond in ${language}. Be supportive, educational, and focus your guidance strictly on this topic.${structuredResponseInstruction}`;
      additionalContext = { ...(context || {}), title: topicTitle, documentation };
    } else {
  systemPrompt = `You are an AI Mentor for SkillForge AI. You help students with their doubts about programming and career development.
Student Profile:
- Name: ${user.name}
- Target Role: ${user.preferences.targetRole?.name || 'Not specified'}
- Skill Level: ${user.preferences.skillLevel}

Respond in ${language}. Be supportive, encouraging, and provide practical advice.${structuredResponseInstruction}`;
    }

    session = await AIChatSession.create({
      user: req.user.id,
      type: 'mentor',
      context: {
        role: user.preferences.targetRole?._id,
        language,
        additionalContext
      },
      messages: [{
        role: 'system',
        content: systemPrompt
      }]
    });
  }

  // Add user message
  session.addMessage('user', message);

  // Call AI Service
  const aiResponse = await AIService.chat({
    messages: session.messages,
    context: { language, additionalContext: session.context?.additionalContext }
  });

  // Add AI response
  session.addMessage('assistant', aiResponse.content, {
    tokensUsed: aiResponse.tokensUsed,
    model: aiResponse.model
  });

  await session.save();

  res.status(200).json({
    success: true,
    data: {
      sessionId: session._id,
      response: aiResponse.content,
      messageCount: session.messages.length
    }
  });
}));

/**
 * @route   POST /api/ai/helper/analyze
 * @desc    AI Helper - Analyze uploaded images/PDFs and teach content
 * @access  Private
 */
router.post('/helper/analyze', protect, aiHelperUpload.array('files', 5), asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const files = req.files || [];

  if (!files.length) {
    throw new ApiError('At least one file is required', 400);
  }

  const extracted = [];

  for (const file of files) {
    let text = '';
    let pageCount = null;

    try {
      if (file.mimetype === 'application/pdf') {
        const parsed = await extractPdfText(file.path);
        text = parsed.text || '';
        pageCount = parsed.pageCount;
      } else {
        text = await extractImageText(file.path);
      }
    } catch (error) {
      text = '';
    }

    extracted.push({
      fileName: file.originalname,
      mimeType: file.mimetype,
      pageCount,
      text
    });
  }

  const combinedText = extracted.map((item, index) => {
    const header = `File ${index + 1}: ${item.fileName} (${item.mimeType}${item.pageCount ? `, ${item.pageCount} pages` : ''})`;
    return `${header}\n${item.text || ''}`;
  }).join('\n\n');

  const readableLength = combinedText.replace(/\s+/g, ' ').trim().length;
  if (readableLength < 20) {
    return res.status(200).json({
      success: true,
      data: {
        response: 'I couldn\'t read the content clearly. Please upload a clearer image or PDF.'
      }
    });
  }

  const systemPrompt = `You are AI Helper for SkillForge AI. Follow these rules strictly:
- Read and extract content from the uploaded file.
- If handwriting or text is unclear, infer meaning where reasonable.
- If the content contains questions or problems: solve them step-by-step and explain clearly.
- If the content contains study notes: summarize key points and teach the concept in simple, structured explanations.
- If diagrams or charts appear: describe them and explain what they represent.
- If multiple pages exist: organize output page-wise or topic-wise.
- Keep responses clear, structured, and learner-friendly.
- If content is unreadable: ask for a clearer upload.
- Never mention internal processing or model details.

Always respond in the following structured format (use Markdown headings and bullet points where appropriate):

## Summary
- Brief 2-4 line overview of what was found.

## Extracted Content
- Page-wise or topic-wise bullet points of the extracted text/notes.

## Questions & Solutions (if any)
- For each question: show steps, reasoning, and final answer.

## Concepts Explained (if any)
- Simple, structured explanations of concepts found in the notes.

## Diagrams/Charts (if any)
- Describe what each diagram/chart shows and what it represents.

## Issues / Unclear Areas
- List unclear parts and ask for a clearer upload if necessary.

If a section is not applicable, write: "Not applicable."`;

  const userPrompt = `Uploaded content (extracted text may be imperfect):\n\n${combinedText}\n\nAdditional user notes: ${notes || 'None'}`;

  const aiResponse = await AIService.chat({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    context: { feature: 'ai-helper' }
  });

  return res.status(200).json({
    success: true,
    data: {
      response: aiResponse.content,
      files: extracted.map((item) => ({
        fileName: item.fileName,
        mimeType: item.mimeType,
        pageCount: item.pageCount || undefined,
        extractedLength: (item.text || '').length
      }))
    }
  });
}));

/**
 * @route   POST /api/ai/interviewer/start
 * @desc    AI Interviewer - Start mock interview
 * @access  Private
 */
router.post('/interviewer/start', protect, asyncHandler(async (req, res) => {
  const { roleId, difficulty = 'medium', topics = [] } = req.body;

  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError('Role not found', 404);
  }

  const user = await User.findById(req.user.id);
  const language = user.preferences.preferredLanguage || 'english';

  const systemPrompt = `You are an AI Technical Interviewer for SkillForge AI. You are conducting a ${difficulty} difficulty mock interview for the ${role.name} position.

  Topics to cover: ${topics.length > 0 ? topics.join(', ') : 'General ' + role.name + ' concepts'}

  Interview Guidelines:
  - Ask one question at a time
  - Wait for the candidate's response before asking the next question
  - Provide brief feedback after each answer
  - Be professional but encouraging
  - Respond in ${language}
  - Format each response with headings and bullet points

  Start by introducing yourself and asking the first question.${structuredResponseInstruction}`;

  // Create interview session
  const session = await AIChatSession.create({
    user: req.user.id,
    type: 'interviewer',
    context: {
      role: roleId,
      language
    },
    interviewData: {
      role: role.name,
      difficulty,
      topics,
      questionsAsked: []
    },
    messages: [{
      role: 'system',
      content: systemPrompt
    }]
  });

  // Get initial interviewer message
  const aiResponse = await AIService.chat({
    messages: session.messages,
    context: { language }
  });

  session.addMessage('assistant', aiResponse.content, {
    tokensUsed: aiResponse.tokensUsed,
    model: aiResponse.model
  });

  await session.save();

  res.status(201).json({
    success: true,
    data: {
      sessionId: session._id,
      role: role.name,
      difficulty,
      message: aiResponse.content
    }
  });
}));

/**
 * @route   POST /api/ai/interviewer/:sessionId/respond
 * @desc    AI Interviewer - Respond to interview question
 * @access  Private
 */
router.post('/interviewer/:sessionId/respond', protect, asyncHandler(async (req, res) => {
  const { answer } = req.body;

  const session = await AIChatSession.findOne({
    _id: req.params.sessionId,
    user: req.user.id,
    type: 'interviewer',
    status: 'active'
  });

  if (!session) {
    throw new ApiError('Interview session not found', 404);
  }

  // Add user answer
  session.addMessage('user', answer);

  // Get AI response (feedback + next question)
  const aiResponse = await AIService.chat({
    messages: session.messages,
    context: { language: session.context.language }
  });

  session.addMessage('assistant', aiResponse.content, {
    tokensUsed: aiResponse.tokensUsed,
    model: aiResponse.model
  });

  await session.save();

  res.status(200).json({
    success: true,
    data: {
      response: aiResponse.content,
      questionCount: session.interviewData.questionsAsked.length
    }
  });
}));

/**
 * @route   POST /api/ai/interviewer/:sessionId/end
 * @desc    AI Interviewer - End interview and get feedback
 * @access  Private
 */
router.post('/interviewer/:sessionId/end', protect, asyncHandler(async (req, res) => {
  const session = await AIChatSession.findOne({
    _id: req.params.sessionId,
    user: req.user.id,
    type: 'interviewer'
  });

  if (!session) {
    throw new ApiError('Interview session not found', 404);
  }

  // Request final evaluation
  session.addMessage('user', 'Please provide a final evaluation of my interview performance with scores and suggestions for improvement.');

  const aiResponse = await AIService.chat({
    messages: session.messages,
    context: { language: session.context.language }
  });

  session.addMessage('assistant', aiResponse.content, {
    tokensUsed: aiResponse.tokensUsed,
    model: aiResponse.model
  });

  session.endSession();
  await session.save();

  res.status(200).json({
    success: true,
    data: {
      feedback: aiResponse.content,
      duration: session.stats.duration,
      messageCount: session.stats.totalMessages
    }
  });
}));

/**
 * @route   POST /api/ai/scheduler/generate-plan
 * @desc    AI Scheduler - Generate adaptive daily study plan
 * @access  Private
 */
router.post('/scheduler/generate-plan', protect, asyncHandler(async (req, res) => {
  const { date } = req.body;

  const user = await User.findById(req.user.id)
    .populate('enrolledRoadmaps.roadmap')
    .populate('preferences.targetRole');

  const language = user.preferences.preferredLanguage || 'english';
  const dailyMinutes = user.preferences.dailyStudyTime * 60;

  // Get current roadmap progress
  const currentEnrollment = user.enrolledRoadmaps.find(er => er.status === 'current');

  // Generate AI suggestions for study plan
  const planSuggestions = await AIService.generateStudyPlan({
    user: {
      name: user.name,
      skillLevel: user.preferences.skillLevel,
      targetRole: user.preferences.targetRole?.name,
      dailyMinutes
    },
    currentRoadmap: currentEnrollment?.roadmap,
    progress: currentEnrollment?.progress || 0,
    language
  });

  res.status(200).json({
    success: true,
    data: planSuggestions
  });
}));

/**
 * @route   GET /api/ai/sessions
 * @desc    Get user's AI chat sessions
 * @access  Private
 */
router.get('/sessions', protect, asyncHandler(async (req, res) => {
  const { type, limit = 10 } = req.query;

  const query = { user: req.user.id };
  if (type) query.type = type;

  const sessions = await AIChatSession.find(query)
    .select('type status startedAt endedAt stats.totalMessages context')
    .sort({ startedAt: -1 })
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    data: sessions
  });
}));

/**
 * @route   GET /api/ai/sessions/:sessionId
 * @desc    Get specific AI chat session
 * @access  Private
 */
router.get('/sessions/:sessionId', protect, asyncHandler(async (req, res) => {
  const session = await AIChatSession.findOne({
    _id: req.params.sessionId,
    user: req.user.id
  }).populate('context.topic', 'title slug');

  if (!session) {
    throw new ApiError('Session not found', 404);
  }

  res.status(200).json({
    success: true,
    data: session
  });
}));

module.exports = router;
