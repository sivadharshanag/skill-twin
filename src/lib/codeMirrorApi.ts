// Code Mirror API Client

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const getAuthToken = (): string | null => {
  return localStorage.getItem('skilltwin_token');
};

const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  
  if (response.status === 401) {
    localStorage.removeItem('skilltwin_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  
  return response;
};

export interface ExecutionStep {
  stepNumber: number;
  lineNumber: number;
  code: string;
  variableStates: Array<{
    name: string;
    value: string;
    type: string;
    scope: string;
  }>;
  callStack: string[];
  output?: string;
  timestamp: number;
}

export interface LogicDivergence {
  step: number;
  planned: string;
  actual: string;
  severity: 'minor' | 'moderate' | 'major';
}

export interface PotentialBug {
  lineNumber: number;
  type: string;
  description: string;
  suggestion: string;
}

export interface ExecutionTrace {
  traceId: string;
  executionSteps: ExecutionStep[];
  totalSteps: number;
  executionTime: number;
  alignment: {
    flowAlignment: number;
    logicDivergence: LogicDivergence[];
    unexpectedBranches: Array<{ lineNumber: number; reason: string }>;
    missingSteps: string[];
    extraSteps: string[];
  };
  insights: {
    potentialBugs: PotentialBug[];
    performanceIssues: Array<{ lineNumber: number; issue: string; impact: string }>;
    logicErrors: Array<{ lineNumber: number; expected: string; actual: string; fix: string }>;
  };
  summary: string;
}

export interface CodeMirrorStats {
  totalTraces: number;
  averageFlowAlignment: number;
  totalBugsFound: number;
  totalLogicErrors: number;
  recentTraces: Array<{
    id: string;
    language: string;
    flowAlignment: number;
    createdAt: string;
  }>;
}

export const codeMirrorApi = {
  // Start execution trace
  async traceExecution(code: string, language: string, sessionId?: string): Promise<ExecutionTrace> {
    const response = await fetchWithAuth(`${API_BASE_URL}/code-mirror/trace`, {
      method: 'POST',
      body: JSON.stringify({ code, language, sessionId }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to trace code execution');
    }
    return response.json();
  },

  // Get trace details
  async getTrace(traceId: string): Promise<ExecutionTrace> {
    const response = await fetchWithAuth(`${API_BASE_URL}/code-mirror/trace/${traceId}`);
    if (!response.ok) throw new Error('Failed to fetch trace');
    return response.json();
  },

  // Get all traces
  async getTraces(filters?: { limit?: number; skip?: number; sessionId?: string }) {
    const params = new URLSearchParams(filters as any);
    const response = await fetchWithAuth(`${API_BASE_URL}/code-mirror/traces?${params}`);
    if (!response.ok) throw new Error('Failed to fetch traces');
    return response.json();
  },

  // Get single execution step
  async getStep(traceId: string, stepNumber: number) {
    const response = await fetchWithAuth(`${API_BASE_URL}/code-mirror/step`, {
      method: 'POST',
      body: JSON.stringify({ traceId, stepNumber }),
    });
    if (!response.ok) throw new Error('Failed to fetch step');
    return response.json();
  },

  // Get statistics
  async getStats(): Promise<CodeMirrorStats> {
    const response = await fetchWithAuth(`${API_BASE_URL}/code-mirror/stats`);
    if (!response.ok) throw new Error('Failed to fetch stats');
    return response.json();
  },
};
