import { fetchWithAuth } from './api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Types
export interface CompanyConfig {
  name: string;
  style: 'friendly' | 'technical' | 'challenging' | 'conversational';
  focusAreas: string[];
}

export interface InterviewQuestion {
  type: 'behavioral' | 'technical' | 'coding' | 'system-design' | 'follow-up';
  question: string;
  description?: string;  // For coding questions
  starterCode?: string;
  round: number;
  parentQuestion?: string;  // For follow-ups
}

export interface AnswerEvaluation {
  score: number;
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  followUpNeeded: boolean;
  keyInsight?: string;
}

export interface InterviewScores {
  communication: number;
  problemSolving: number;
  technicalDepth: number;
  codeQuality: number;
  pressureHandling: number;
}

export interface InterviewSummary {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  readinessAssessment: string;
  comparativeAnalysis?: string;
}

export interface InterviewExchange {
  type: string;
  question: string;
  answer?: string;
  code?: string;
  timestamp: Date;
  duration?: number;
  evaluation?: AnswerEvaluation;
}

export interface ReplayEvent {
  timestamp: Date;
  eventType: string;
  data: any;
  aiCommentary?: string;
}

export interface ReplayCommentary {
  moment: number;
  timestamp: string;
  commentary: string;
}

export interface InterviewSession {
  sessionId: string;
  interviewType: string;
  targetCompany: string;
  targetRole: string;
  difficulty: string;
  status: 'not-started' | 'in-progress' | 'completed' | 'abandoned';
  currentRound: number;
  totalRounds: number;
  exchanges: InterviewExchange[];
  overallScore?: number;
  verdict?: 'strong-hire' | 'hire' | 'lean-hire' | 'lean-no-hire' | 'no-hire' | 'pending';
  scores?: InterviewScores;
  aiSummary?: InterviewSummary;
  interviewerPersona: {
    name: string;
    style: string;
    company: string;
  };
  startedAt?: Date;
  completedAt?: Date;
  totalDuration?: number;
}

export interface StartInterviewResponse {
  sessionId: string;
  greeting: string;
  interviewerName: string;
  firstQuestion: InterviewQuestion;
  currentRound: number;
  totalRounds: number;
}

export interface AnswerResponse {
  evaluation: AnswerEvaluation;
  nextQuestion: InterviewQuestion | null;
  currentRound: number;
  totalRounds: number;
  interviewComplete: boolean;
  exchangeCount: number;
}

export interface CompleteResponse {
  sessionId: string;
  verdict: string;
  overallScore: number;
  scores: InterviewScores;
  summary: InterviewSummary;
  duration: number;
}

export interface ReplayData {
  sessionId: string;
  company: string;
  role: string;
  duration: number;
  verdict: string;
  overallScore: number;
  exchanges: InterviewExchange[];
  replayEvents: ReplayEvent[];
  commentary: ReplayCommentary[];
  scores: InterviewScores;
  summary: InterviewSummary;
}

// API Functions

/**
 * Get available company configurations
 */
export const getCompanies = async (): Promise<CompanyConfig[]> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/companies`);
  if (!response.ok) {
    throw new Error('Failed to get companies');
  }
  return response.json();
};

/**
 * Start a new interview session
 */
export const startInterview = async (
  interviewType: string,
  targetCompany: string,
  targetRole: string,
  difficulty: string
): Promise<StartInterviewResponse> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ interviewType, targetCompany, targetRole, difficulty })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to start interview');
  }
  return response.json();
};

/**
 * Submit an answer to the current question
 */
export const submitAnswer = async (
  sessionId: string,
  question: string,
  answer: string,
  code: string | undefined,
  questionType: string,
  duration: number
): Promise<AnswerResponse> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/${sessionId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, answer, code, questionType, duration })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to submit answer');
  }
  return response.json();
};

/**
 * Complete the interview and get final evaluation
 */
export const completeInterview = async (sessionId: string): Promise<CompleteResponse> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/${sessionId}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to complete interview');
  }
  return response.json();
};

/**
 * Get interview session details
 */
export const getInterviewSession = async (sessionId: string): Promise<InterviewSession> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/${sessionId}`);
  
  if (!response.ok) {
    throw new Error('Failed to get interview session');
  }
  return response.json();
};

/**
 * Get replay data with AI commentary
 */
export const getInterviewReplay = async (sessionId: string): Promise<ReplayData> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/${sessionId}/replay`);
  
  if (!response.ok) {
    throw new Error('Failed to get replay data');
  }
  return response.json();
};

/**
 * Get user's interview history
 */
export const getInterviewHistory = async (): Promise<InterviewSession[]> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/sessions/history`);
  
  if (!response.ok) {
    throw new Error('Failed to get interview history');
  }
  return response.json();
};

/**
 * Abandon an in-progress interview
 */
export const abandonInterview = async (sessionId: string): Promise<void> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/interview/${sessionId}/abandon`, {
    method: 'POST'
  });
  
  if (!response.ok) {
    throw new Error('Failed to abandon interview');
  }
};

export default {
  getCompanies,
  startInterview,
  submitAnswer,
  completeInterview,
  getInterviewSession,
  getInterviewReplay,
  getInterviewHistory,
  abandonInterview
};
