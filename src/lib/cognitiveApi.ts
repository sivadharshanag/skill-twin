// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const getAuthToken = (): string | null => {
  return localStorage.getItem('skilltwin_token');
};

const getHeaders = (): HeadersInit => {
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });
  
  if (response.status === 401) {
    localStorage.removeItem('skilltwin_token');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw new Error('Unauthorized - please login again');
  }
  
  return response;
};

// Types for Cognitive Lab
export interface Problem {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  description: string;
  examples: Array<{ input: string; output: string }>;
  constraints: string[];
}

export interface ThoughtCapture {
  explanation: string;
  approachType: 'iterative' | 'recursive' | 'dynamic-programming' | 'greedy' | 'divide-conquer' | 'backtracking' | 'other';
  plannedSteps: Array<{ stepNumber: number; description: string }>;
  expectedTimeComplexity?: string;
  expectedSpaceComplexity?: string;
  identifiedEdgeCases?: string[];
  thinkingDuration?: number;
  captureMethod?: 'text' | 'voice' | 'structured';
}

export interface CodeSubmission {
  code: string;
  language: 'javascript' | 'python' | 'java' | 'cpp' | 'c';
  codingDuration?: number;
  numberOfEdits?: number;
  majorRewrites?: number;
}

export interface AlignmentAnalysis {
  alignmentScore: number;
  scores: {
    approachAlignment: number;
    stepConsistency: number;
    edgeCaseHandling: number;
    complexityAlignment: number;
    codeQuality: number;
  };
  drifts: Array<{
    type: string;
    severity: 'minor' | 'moderate' | 'major';
    description: string;
    location: string;
    impact: string;
  }>;
  strengths: string[];
  weaknesses: string[];
  recommendations: Array<{
    category: string;
    suggestion: string;
    priority: 'low' | 'medium' | 'high';
  }>;
  geminiAnalysis: {
    thoughtQuality: string;
    implementationQuality: string;
    alignmentSummary: string;
    interviewReadiness: string;
  };
}

export interface SessionResult {
  sessionId: string;
  alignmentScore: number;
  analysis: AlignmentAnalysis;
  skillTwinUpdates: {
    metricsUpdated: Array<{
      metric: string;
      previousValue: number;
      newValue: number;
      change: number;
    }>;
    cognitivePatterns: string[];
    improvementAreas: string[];
  };
  skillUpdated?: {
    name: string;
    mastery: number;
    confidence: number;
  };
}

export interface CognitiveStats {
  cognitiveMetrics: {
    planningMaturity: number;
    executionDiscipline: number;
    problemSolvingStability: number;
    interviewReadinessFactor: number;
    lastUpdated?: string;
  };
  sessionStats: {
    totalSessions: number;
    averageAlignment: number;
    alignmentTrend: number[];
    recentDrifts: any[];
  };
  improvements: {
    planningProgress: number;
    commonStrengths: string[];
    commonWeaknesses: string[];
  };
}

// Cognitive Lab API
export const cognitiveApi = {
  // Get practice problems
  async getProblems(filters?: { difficulty?: string; category?: string; limit?: number }) {
    const params = new URLSearchParams(filters as any);
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/problems?${params}`);
    if (!response.ok) throw new Error('Failed to fetch problems');
    return response.json();
  },

  // Get specific problem
  async getProblem(problemId: string): Promise<Problem> {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/problems/${problemId}`);
    if (!response.ok) throw new Error('Failed to fetch problem');
    return response.json();
  },

  // Start new session
  async startSession(problemId: string) {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/sessions/start`, {
      method: 'POST',
      body: JSON.stringify({ problemId }),
    });
    if (!response.ok) throw new Error('Failed to start session');
    return response.json();
  },

  // Submit thought capture
  async submitThought(sessionId: string, thoughtData: ThoughtCapture) {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/sessions/${sessionId}/thought`, {
      method: 'POST',
      body: JSON.stringify(thoughtData),
    });
    if (!response.ok) throw new Error('Failed to submit thought');
    return response.json();
  },

  // Submit code and get analysis
  async submitCode(sessionId: string, codeData: CodeSubmission): Promise<SessionResult> {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/sessions/${sessionId}/submit`, {
      method: 'POST',
      body: JSON.stringify(codeData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to analyze code');
    }
    return response.json();
  },

  // Get session details
  async getSession(sessionId: string) {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/sessions/${sessionId}`);
    if (!response.ok) throw new Error('Failed to fetch session');
    return response.json();
  },

  // Get session history
  async getSessions(filters?: { limit?: number; skip?: number; difficulty?: string; completed?: boolean }) {
    const params = new URLSearchParams(filters as any);
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/sessions?${params}`);
    if (!response.ok) throw new Error('Failed to fetch sessions');
    return response.json();
  },

  // Get cognitive statistics
  async getStats(): Promise<CognitiveStats> {
    const response = await fetchWithAuth(`${API_BASE_URL}/cognitive/stats`);
    if (!response.ok) throw new Error('Failed to fetch stats');
    return response.json();
  },
};
