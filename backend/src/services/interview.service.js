import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Gemini AI setup with key rotation
const GEMINI_KEYS = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3
].filter(Boolean);

// Debug: Log key availability
console.log(`🔑 Interview Service: ${GEMINI_KEYS.length} Gemini API keys loaded`);

let currentKeyIndex = 0;

const getGeminiClient = () => {
  if (GEMINI_KEYS.length === 0) {
    throw new Error('No Gemini API keys configured');
  }
  const key = GEMINI_KEYS[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % GEMINI_KEYS.length;
  return new GoogleGenerativeAI(key);
};

// Company-specific interview configurations
const COMPANY_CONFIGS = {
  'Google': {
    style: 'technical',
    focusAreas: ['algorithms', 'scalability', 'clean-code'],
    behavioralWeight: 0.3,
    technicalWeight: 0.7,
    intro: "Hi! I'm Alex, a Software Engineer at Google. Thanks for taking the time to chat today. Before we dive into the technical stuff, I'd love to hear a bit about you."
  },
  'Meta': {
    style: 'challenging',
    focusAreas: ['product-sense', 'scalability', 'move-fast'],
    behavioralWeight: 0.4,
    technicalWeight: 0.6,
    intro: "Hey! I'm Jordan from Meta's engineering team. We like to move fast here, so let's jump right in. Tell me about something you've built that you're proud of."
  },
  'Amazon': {
    style: 'conversational',
    focusAreas: ['leadership-principles', 'customer-obsession', 'ownership'],
    behavioralWeight: 0.5,
    technicalWeight: 0.5,
    intro: "Hello! I'm Sam from Amazon. At Amazon, we deeply value our Leadership Principles. Let's start with a situation where you demonstrated ownership."
  },
  'Startup': {
    style: 'friendly',
    focusAreas: ['full-stack', 'scrappy', 'learning-speed'],
    behavioralWeight: 0.3,
    technicalWeight: 0.7,
    intro: "Hey there! I'm the CTO at our startup. We're a small team, so everyone wears multiple hats. What excites you about joining an early-stage company?"
  },
  'Generic Tech': {
    style: 'friendly',
    focusAreas: ['fundamentals', 'problem-solving', 'communication'],
    behavioralWeight: 0.4,
    technicalWeight: 0.6,
    intro: "Hi! I'm Alex, and I'll be your interviewer today. Let's start with a quick introduction - tell me about yourself and what brings you here."
  }
};

// Question bank by type
const QUESTION_TEMPLATES = {
  behavioral: [
    "Tell me about a challenging project you worked on. What made it challenging and how did you overcome it?",
    "Describe a time when you had to learn something new quickly. How did you approach it?",
    "Tell me about a time you disagreed with a teammate. How did you handle it?",
    "What's the most impactful code you've written? Walk me through your thought process.",
    "Describe a failure you've experienced. What did you learn from it?"
  ],
  technical: [
    "Explain how you would design a URL shortener like bit.ly.",
    "What's the difference between SQL and NoSQL databases? When would you use each?",
    "How does HTTPS work? Walk me through a request.",
    "Explain the concept of time complexity. Give examples of O(1), O(n), and O(n²).",
    "What is the event loop in JavaScript? How does it handle async operations?"
  ],
  coding: [
    {
      title: "Two Sum",
      description: "Given an array of integers and a target, return indices of two numbers that add up to target.",
      difficulty: "easy",
      starterCode: "function twoSum(nums, target) {\n  // Your code here\n}"
    },
    {
      title: "Valid Parentheses",
      description: "Given a string containing just '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
      difficulty: "easy",
      starterCode: "function isValid(s) {\n  // Your code here\n}"
    },
    {
      title: "Merge Intervals",
      description: "Given an array of intervals, merge all overlapping intervals.",
      difficulty: "medium",
      starterCode: "function merge(intervals) {\n  // Your code here\n}"
    }
  ]
};

/**
 * Generate the initial greeting for an interview
 */
export const generateInterviewIntro = (targetCompany, targetRole, interviewerName = 'Alex') => {
  const config = COMPANY_CONFIGS[targetCompany] || COMPANY_CONFIGS['Generic Tech'];
  return {
    greeting: config.intro,
    interviewerName,
    style: config.style
  };
};

/**
 * Generate the next question based on interview progress
 */
export const generateNextQuestion = async (session, userSkills = []) => {
  const { exchanges, currentRound, totalRounds, targetCompany, difficulty } = session;
  const config = COMPANY_CONFIGS[targetCompany] || COMPANY_CONFIGS['Generic Tech'];
  
  // Determine question type based on round
  let questionType;
  if (currentRound === 1) {
    questionType = 'behavioral';
  } else if (currentRound === totalRounds) {
    questionType = 'coding';
  } else if (currentRound === totalRounds - 1 && session.interviewType === 'full-loop') {
    questionType = 'system-design';
  } else {
    questionType = 'technical';
  }
  
  // Check if we need a follow-up
  const lastExchange = exchanges[exchanges.length - 1];
  if (lastExchange?.evaluation?.followUpNeeded) {
    return await generateFollowUpQuestion(lastExchange, config);
  }
  
  // Generate contextual question using AI
  try {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `You are ${session.interviewerPersona?.name || 'Alex'}, a ${config.style} interviewer at ${targetCompany}.

Generate ONE ${questionType} interview question for a ${difficulty}-level ${session.targetRole} position.

${questionType === 'behavioral' ? 'Focus on past experiences, problem-solving, and teamwork.' : ''}
${questionType === 'technical' ? `Focus on: ${config.focusAreas.join(', ')}` : ''}
${questionType === 'coding' ? 'Provide a coding problem with clear requirements.' : ''}

Previous questions asked: ${exchanges.map(e => e.question).join(' | ') || 'None yet'}

${userSkills.length > 0 ? `Candidate's skills: ${userSkills.map(s => s.name).join(', ')}` : ''}

Respond with ONLY the question, no preamble. Be conversational and natural.
${questionType === 'coding' ? 'Format: PROBLEM_TITLE: [title]\nDESCRIPTION: [description]\nSTARTER_CODE: [code]' : ''}`;

    const result = await model.generateContent(prompt);
    const questionText = result.response.text().trim();
    
    // Parse coding question if applicable
    if (questionType === 'coding' && questionText.includes('PROBLEM_TITLE:')) {
      const titleMatch = questionText.match(/PROBLEM_TITLE:\s*(.+)/);
      const descMatch = questionText.match(/DESCRIPTION:\s*(.+)/s);
      const codeMatch = questionText.match(/STARTER_CODE:\s*```[\w]*\n?([\s\S]*?)```/);
      
      return {
        type: questionType,
        question: titleMatch ? titleMatch[1].trim() : 'Coding Challenge',
        description: descMatch ? descMatch[1].split('STARTER_CODE:')[0].trim() : questionText,
        starterCode: codeMatch ? codeMatch[1].trim() : 'function solution() {\n  // Your code here\n}',
        round: currentRound
      };
    }
    
    return {
      type: questionType,
      question: questionText,
      round: currentRound
    };
  } catch (error) {
    console.error('AI question generation failed:', error);
    // Fallback to template questions
    const templates = QUESTION_TEMPLATES[questionType] || QUESTION_TEMPLATES.behavioral;
    const randomQ = templates[Math.floor(Math.random() * templates.length)];
    
    if (questionType === 'coding') {
      return { type: questionType, ...randomQ, round: currentRound };
    }
    return { type: questionType, question: randomQ, round: currentRound };
  }
};

/**
 * Generate a follow-up question based on previous answer
 */
export const generateFollowUpQuestion = async (previousExchange, config) => {
  try {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `You are a ${config.style} technical interviewer.

The candidate answered this question: "${previousExchange.question}"
Their answer: "${previousExchange.answer}"

Their answer was unclear or incomplete. Generate ONE brief follow-up question to:
- Clarify their thinking
- Dig deeper into their reasoning
- Understand their approach better

Be conversational. Just the question, no preamble.`;

    const result = await model.generateContent(prompt);
    return {
      type: 'follow-up',
      question: result.response.text().trim(),
      parentQuestion: previousExchange.question
    };
  } catch (error) {
    return {
      type: 'follow-up',
      question: "Could you elaborate on that a bit more? I'd like to understand your thought process better.",
      parentQuestion: previousExchange.question
    };
  }
};

/**
 * Evaluate a candidate's answer
 */
export const evaluateAnswer = async (question, answer, code, questionType, targetCompany) => {
  const config = COMPANY_CONFIGS[targetCompany] || COMPANY_CONFIGS['Generic Tech'];
  
  try {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `You are an expert interviewer at ${targetCompany}. Evaluate this interview response.

Question Type: ${questionType}
Question: "${question}"
${questionType === 'coding' ? `Code Solution:\n\`\`\`\n${code}\n\`\`\`` : `Answer: "${answer}"`}

Evaluate on a scale of 0-100 and provide brief feedback.

Respond in this exact JSON format:
{
  "score": <number 0-100>,
  "feedback": "<2-3 sentences of constructive feedback>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "weaknesses": ["<weakness 1>"],
  "followUpNeeded": <true if answer was vague/incomplete, false otherwise>,
  "keyInsight": "<one sentence insight for replay theater>"
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    
    // Parse JSON response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Invalid JSON response');
  } catch (error) {
    console.error('Evaluation failed:', error);
    return {
      score: 65,
      feedback: "Your answer addressed the core question. Consider providing more specific examples.",
      strengths: ["Understood the question"],
      weaknesses: ["Could use more detail"],
      followUpNeeded: false,
      keyInsight: "Candidate showed understanding but could elaborate more."
    };
  }
};

/**
 * Generate final interview summary and verdict
 */
export const generateInterviewSummary = async (session) => {
  const { exchanges, targetCompany, targetRole, scores } = session;
  
  // Calculate average scores
  const avgScore = exchanges.reduce((sum, e) => sum + (e.evaluation?.score || 0), 0) / exchanges.length;
  
  try {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const exchangeSummary = exchanges.map((e, i) => 
      `Q${i+1} (${e.type}): "${e.question.substring(0, 100)}..." - Score: ${e.evaluation?.score || 'N/A'}`
    ).join('\n');
    
    const prompt = `You are the hiring committee at ${targetCompany} reviewing an interview for ${targetRole}.

Interview Summary:
${exchangeSummary}

Overall Average Score: ${avgScore.toFixed(1)}%

Provide a comprehensive evaluation in this JSON format:
{
  "verdict": "<one of: strong-hire, hire, lean-hire, lean-no-hire, no-hire>",
  "overallScore": <number 0-100>,
  "communication": <score 0-100>,
  "problemSolving": <score 0-100>,
  "technicalDepth": <score 0-100>,
  "codeQuality": <score 0-100>,
  "pressureHandling": <score 0-100>,
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "recommendations": ["<specific recommendation 1>", "<recommendation 2>"],
  "readinessAssessment": "<2-3 sentences on their readiness for ${targetRole}>",
  "hiringManagerNote": "<1 sentence as if writing to hiring manager>"
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Invalid JSON response');
  } catch (error) {
    console.error('Summary generation failed:', error);
    
    // Determine verdict based on score
    let verdict = 'lean-no-hire';
    if (avgScore >= 85) verdict = 'strong-hire';
    else if (avgScore >= 75) verdict = 'hire';
    else if (avgScore >= 65) verdict = 'lean-hire';
    else if (avgScore >= 50) verdict = 'lean-no-hire';
    else verdict = 'no-hire';
    
    return {
      verdict,
      overallScore: Math.round(avgScore),
      communication: 70,
      problemSolving: 70,
      technicalDepth: 65,
      codeQuality: 70,
      pressureHandling: 65,
      strengths: ["Showed effort", "Completed all questions"],
      weaknesses: ["Room for improvement in depth"],
      recommendations: ["Practice more coding problems", "Work on explaining thought process"],
      readinessAssessment: `Candidate shows potential for ${targetRole} with continued practice.`,
      hiringManagerNote: "Promising candidate who would benefit from mentorship."
    };
  }
};

/**
 * Generate AI commentary for replay theater
 */
export const generateReplayCommentary = async (session) => {
  const { exchanges, replayEvents } = session;
  
  try {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `You are a sports-commentator-style analyst reviewing a coding interview. 
Generate engaging commentary for each moment in this interview:

${exchanges.map((e, i) => `
Moment ${i+1}: Question "${e.question.substring(0, 80)}..."
Answer quality: ${e.evaluation?.score || 'N/A'}%
Duration: ${e.duration ? Math.round(e.duration/1000) + 's' : 'unknown'}
`).join('\n')}

For each moment, provide a brief, insightful commentary like:
"At the 2-minute mark, we see the candidate pause - a classic sign of deep thinking, not hesitation..."

Respond with a JSON array:
[
  {"moment": 1, "timestamp": "0:00", "commentary": "<engaging commentary>"},
  ...
]`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return [];
  } catch (error) {
    console.error('Commentary generation failed:', error);
    return exchanges.map((e, i) => ({
      moment: i + 1,
      timestamp: `${i}:00`,
      commentary: e.evaluation?.keyInsight || "The candidate addresses this question..."
    }));
  }
};

export default {
  generateInterviewIntro,
  generateNextQuestion,
  generateFollowUpQuestion,
  evaluateAnswer,
  generateInterviewSummary,
  generateReplayCommentary,
  COMPANY_CONFIGS
};
