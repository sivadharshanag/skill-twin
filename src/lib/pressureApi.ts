import { fetchWithAuth } from './api';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// TypeScript Interfaces
export interface KeystrokeEvent {
  timestamp: Date;
  key: string;
  eventType: 'keydown' | 'keyup';
  code?: string;
  cursorPosition?: number;
}

export interface PauseEvent {
  startTime: Date;
  endTime?: Date;
  duration?: number;
  codeBeforePause?: string;
  codeAfterPause?: string;
}

export interface PanicMoment {
  timestamp: Date;
  reason: string;
  severity: 'mild' | 'moderate' | 'severe';
}

export interface PerformanceMetrics {
  averageTypingSpeed: number;
  peakTypingSpeed: number;
  totalPauses: number;
  longestPause: number;
  backspacePercentage: number;
  productivityRate: number;
}

export interface TimeManagement {
  planningPhase: number;
  implementationPhase: number;
  debuggingPhase: number;
  rushingDetected: boolean;
}

export interface StressTimelinePoint {
  intervalIndex: number;
  timeElapsed: number;
  stressIntensity: number;
  indicators: {
    backspaceRate: number;
    pauseCount: number;
    avgPauseDuration: number;
    typingSpeed: number;
    timePressure: number;
  };
  events: {
    keystrokes: number;
    deletions: number;
    pauses: number;
  };
}

export interface PerformanceDegradationMetric {
  interval: number;
  minute: number;
  accuracy: number;
  speed: number;
  decisionLatency: number;
  degradation: number;
  baseline: boolean;
}

export interface PerformanceDegradation {
  degradationDetected: boolean;
  maxDegradation: number;
  metrics: PerformanceDegradationMetric[];
  baseline: {
    accuracy: number;
    speed: number;
  };
}

export interface PressureAnalysis {
  pressureScore: number;
  stressLevel: 'low' | 'moderate' | 'high' | 'extreme';
  panicMoments: PanicMoment[];
  performanceMetrics: PerformanceMetrics;
  stressTimeline?: StressTimelinePoint[];
  performanceDegradation?: PerformanceDegradation;
  recommendations?: string[];
  timeManagement?: TimeManagement;
}

export interface PressureInsights {
  aiAnalysis: string;
  strengthsUnderPressure: string[];
  weaknessesUnderPressure: string[];
  comparisonToNoPressure: string;
}

export interface PressureSession {
  sessionId: string;
  problemId: string;
  problemTitle: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number;
  timeSpent?: number;
  completionStatus: 'in-progress' | 'completed' | 'timeout' | 'abandoned';
  submittedCode?: string;
  analysis?: PressureAnalysis;
  insights?: PressureInsights;
  createdAt: Date;
}

export interface PressureStats {
  totalSessions: number;
  averagePressureScore: number;
  averageStressLevel: string;
  completionRate: number;
  averageTimeUsage: number;
  recentSessions?: Array<{
    problemTitle: string;
    difficulty: string;
    pressureScore: number;
    stressLevel: string;
    completedAt: Date;
  }>;
}

// API Methods

/**
 * Start a new pressure session
 */
export const startPressureSession = async (
  problemId: string,
  problemTitle: string,
  difficulty: 'easy' | 'medium' | 'hard',
  timeLimit: number
): Promise<{ sessionId: string; timeRemaining: number }> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problemId, problemTitle, difficulty, timeLimit })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to start pressure session');
  }
  
  return response.json();
};

/**
 * Record a keystroke event
 */
export const recordKeystroke = async (
  sessionId: string,
  key: string,
  eventType: 'keydown' | 'keyup',
  code?: string,
  cursorPosition?: number
): Promise<{ timeRemaining: number }> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/keystroke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, key, eventType, code, cursorPosition })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to record keystroke');
  }
  
  return response.json();
};

/**
 * Record a pause event
 */
export const recordPause = async (
  sessionId: string,
  startTime: Date,
  endTime?: Date,
  codeBeforePause?: string,
  codeAfterPause?: string
): Promise<void> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/pause`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId,
      startTime: startTime.toISOString(),
      endTime: endTime?.toISOString(),
      codeBeforePause,
      codeAfterPause
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to record pause');
  }
};

/**
 * Submit solution and get analysis
 */
export const submitSolution = async (
  sessionId: string,
  code: string
): Promise<{ analysis: PressureAnalysis }> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, code })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to submit solution');
  }
  
  return response.json();
};

/**
 * Get session details
 */
export const getPressureSession = async (sessionId: string): Promise<PressureSession> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/session/${sessionId}`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch session');
  }
  
  return response.json();
};

/**
 * Get all user sessions
 */
export const getPressureSessions = async (): Promise<{ sessions: PressureSession[] }> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/sessions`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch sessions');
  }
  
  return response.json();
};

/**
 * Get pressure statistics
 */
export const getPressureStats = async (): Promise<PressureStats> => {
  const response = await fetchWithAuth(`${API_BASE_URL}/pressure/stats`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch stats');
  }
  
  return response.json();
};
