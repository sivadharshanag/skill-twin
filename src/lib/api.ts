// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Helper function to get auth token
const getAuthToken = (): string | null => {
  return localStorage.getItem('skilltwin_token');
};

// Helper function to create headers with auth token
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

// Helper function for API requests with auth
const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });
  
  // Handle unauthorized responses
  if (response.status === 401) {
    localStorage.removeItem('skilltwin_token');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw new Error('Unauthorized - please login again');
  }
  
  return response;
};

// Types
export interface User {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  onboarding: {
    completed: boolean;
    targetRole: string;
    hoursPerDay: number;
    targetWeeks: number;
    experienceLevel: string;
  };
  readinessScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  totalLearningHours: number;
  streak: {
    current: number;
    longest: number;
    lastActivityDate: string;
  };
}

export interface Skill {
  _id: string;
  userId: string;
  name: string;
  category: string;
  mastery: number;
  stability: number;
  confidence: number;
  retention: number;
  status: 'strong' | 'developing' | 'weak';
  lastPracticed?: string;
  practiceHistory: Array<{
    date: string;
    duration: number;
    scoreImprovement: {
      mastery: number;
      stability: number;
      confidence: number;
      retention: number;
    };
    activityType: string;
  }>;
}

export interface PracticeResult {
  skill: Skill;
  improvements: {
    mastery: number;
    stability: number;
    confidence: number;
    retention: number;
  };
  aiFeedback: {
    observation: string;
    impact: string;
    advice: string;
  };
}

export interface Task {
  _id: string;
  title: string;
  reason: string;
  duration: string;
  type: 'mandatory' | 'optional';
  completed: boolean;
  completedAt?: string;
  skillName: string;
}

export interface Week {
  number: number;
  focus: string;
  tasks: Task[];
  progress: number;
}

export interface Roadmap {
  _id: string;
  userId: string;
  targetRole: string;
  totalWeeks: number;
  weeks: Week[];
  overallProgress: number;
  aiRecommendations: Array<{
    date: string;
    message: string;
    priority: string;
  }>;
}

export interface Simulation {
  _id: string;
  userId: string;
  type: string;
  targetRole: string;
  successProbability: number;
  riskLevel: 'low' | 'medium' | 'high';
  confidenceUnderPressure: number;
  failureAreas: Array<{
    area: string;
    probability: number;
    reason: string;
  }>;
  strengths: Array<{
    area: string;
    confidence: number;
  }>;
  aiInsight: {
    observation: string;
    impact: string;
    advice: string;
  };
  createdAt: string;
}

export interface Activity {
  _id: string;
  userId: string;
  type: string;
  action: string;
  details?: {
    skillName?: string;
    improvement?: number;
  };
  impact: string;
  createdAt: string;
}

export interface SkillStats {
  total: number;
  strong: number;
  developing: number;
  weak: number;
  avgMastery: number;
  avgConfidence: number;
  avgStability: number;
  avgRetention: number;
}

// Helper function for API calls
async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `API Error: ${response.status}`);
  }

  return response.json();
}

// User API
export const userApi = {
  getProfile: (userId?: string) => 
    apiCall<User>(`/users/profile`),
  
  updateProfile: (userId: string, data: Partial<User>) =>
    apiCall<User>(`/users/profile`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  completeOnboarding: (userId: string, data: User['onboarding']) =>
    apiCall<User>(`/users/onboarding`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getActivities: (userId: string) =>
    apiCall<Activity[]>(`/users/activities`),
  
  recalculateReadiness: (userId: string) =>
    apiCall<{ readinessScore: number; riskLevel: string; user: User }>(
      `/users/recalculate-readiness`,
      { method: 'POST' }
    ),
};

// Skills API
export const skillsApi = {
  getAll: (userId: string) =>
    apiCall<Skill[]>(`/skills/${userId}`),
  
  getOne: (userId: string, skillId: string) =>
    apiCall<Skill>(`/skills/${userId}/${skillId}`),
  
  practice: (userId: string, skillId: string, data: { 
    activityType?: string; 
    duration?: number; 
    performance?: 'excellent' | 'good' | 'average' | 'poor';
  }) =>
    apiCall<PracticeResult>(`/skills/practice/${userId}/${skillId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (userId: string, skillId: string, data: Partial<Skill>) =>
    apiCall<Skill>(`/skills/${userId}/${skillId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  add: (userId: string, data: Partial<Skill>) =>
    apiCall<Skill>(`/skills/${userId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getStats: (userId: string) =>
    apiCall<SkillStats>(`/skills/stats/${userId}`),
};

// Roadmap API
export const roadmapApi = {
  get: (userId: string) =>
    apiCall<Roadmap>(`/roadmap/${userId}`),
  
  generate: (userId: string, targetRole?: string) =>
    apiCall<Roadmap>(`/roadmap/generate/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ targetRole }),
    }),
  
  completeTask: (userId: string, weekNumber: number, taskId: string) =>
    apiCall<{ roadmap: Roadmap; completedTask: Task }>(
      `/roadmap/complete-task/${userId}/${weekNumber}/${taskId}`,
      { method: 'POST' }
    ),
  
  uncompleteTask: (userId: string, weekNumber: number, taskId: string) =>
    apiCall<{ roadmap: Roadmap; task: Task }>(
      `/roadmap/uncomplete-task/${userId}/${weekNumber}/${taskId}`,
      { method: 'POST' }
    ),
};

// Simulations API
export const simulationsApi = {
  getHistory: (userId: string) =>
    apiCall<Simulation[]>(`/simulations/${userId}`),
  
  getLatest: (userId: string) =>
    apiCall<Simulation | null>(`/simulations/latest/${userId}`),
  
  run: (userId: string, data?: { type?: string; targetRole?: string }) =>
    apiCall<Simulation>(`/simulations/run/${userId}`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),
};

// AI API
export const aiApi = {
  generateInsights: (data: {
    skills: Skill[];
    readinessScore: number;
    weakestSkill?: Skill;
    strongestSkill?: Skill;
  }) =>
    apiCall<{ success: boolean; insights: { observation: string; impact: string; advice: string } }>(
      '/ai/insights',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  generateRoadmap: (data: { skills: Skill[]; targetWeeks?: number }) =>
    apiCall<{
      success: boolean;
      roadmap: Array<{
        weekNumber: number;
        title: string;
        focus: string;
        skills: string[];
        estimatedHours: number;
        tasks: Array<{
          title: string;
          description: string;
          estimatedHours: number;
        }>;
      }>;
    }>('/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  analyzeCode: (data: {
    code: string;
    language: string;
    problemDescription: string;
  }) =>
    apiCall<{
      success: boolean;
      analysis: {
        score: number;
        strengths: string[];
        improvements: string[];
        timeComplexity: string;
        spaceComplexity: string;
      };
    }>('/ai/analyze-code', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  analyzeGitHub: (username: string) =>
    apiCall<{
      success: boolean;
      data: {
        username: string;
        profileData: {
          name: string;
          bio: string;
          publicRepos: number;
          followers: number;
          accountAge: number;
          avatarUrl: string;
          url: string;
        };
        activityScore: number;
        topLanguages: Array<{ language: string; count: number }>;
        recentActivity: {
          totalEvents: number;
          commitCount: number;
          lastActiveDate: string;
        };
        topRepositories: Array<{
          name: string;
          language: string;
          stars: number;
          description: string;
          url: string;
        }>;
        insights: string[];
        overallScore: number;
      };
    }>('/ai/github/analyze', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),

  analyzeLeetCode: (username: string) =>
    apiCall<{
      success: boolean;
      data: {
        username: string;
        totalSolved: number;
        easySolved: number;
        mediumSolved: number;
        hardSolved: number;
        ranking: number;
        acceptanceRate: number;
        contributionPoints: number;
        reputation: number;
      };
    }>('/ai/leetcode/analyze', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),
};

// Jobs API
export interface Job {
  _id: string;
  recruiterId: string;
  title: string;
  description: string;
  department: string;
  requiredSkills: string[];
  experienceLevel: 'fresher' | 'junior' | 'mid' | 'senior';
  jobCategory: string;
  location: string;
  employmentType: 'Full-time' | 'Contract' | 'Part-time' | 'Internship';
  salaryMin?: number;
  salaryMax?: number;
  status: 'active' | 'closed' | 'draft';
  applicantCount: number;
  openings: number;
  company: string;
  companyDescription?: string;
  applicationDeadline?: string;
  createdAt: string;
}

export interface Application {
  _id: string;
  applicantId: string;
  jobId: string | Job;
  coverLetter?: string;
  status: 'pending' | 'under_review' | 'selected' | 'rejected' | 'reviewing' | 'shortlisted' | 'interview' | 'hired';
  aiInsights?: {
    overallScore: number;
    skillMatch: number;
    strengths: string[];
    gaps: string[];
    recommendation: 'select' | 'review' | 'reject';
  };
  appliedAt: string;
}

export const jobsApi = {
  getAll: (params?: { search?: string; experienceLevel?: string; employmentType?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiCall<Job[]>(`/jobs${query ? `?${query}` : ''}`);
  },
  
  getById: (jobId: string) =>
    apiCall<Job>(`/jobs/${jobId}`),
  
  create: (recruiterId: string, data: Partial<Job>) =>
    apiCall<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify({ ...data, recruiterId }),
    }),
  
  update: (jobId: string, recruiterId: string, data: Partial<Job>) =>
    apiCall<Job>(`/jobs/${jobId}`, {
      method: 'PUT',
      body: JSON.stringify({ ...data, recruiterId }),
    }),
  
  delete: (jobId: string, recruiterId: string) =>
    apiCall<{ message: string }>(`/jobs/${jobId}`, {
      method: 'DELETE',
      body: JSON.stringify({ recruiterId }),
    }),
  
  getByRecruiter: (recruiterId: string) =>
    apiCall<Job[]>(`/jobs/recruiter/${recruiterId}`),
  
  getRecruiterStats: (recruiterId: string) =>
    apiCall<{
      totalJobs: number;
      activeJobs: number;
      totalApplicants: number;
      pendingCount: number;
      reviewingCount: number;
      selectedCount: number;
      rejectedCount: number;
      avgScore: number;
    }>(`/jobs/recruiter/${recruiterId}/stats`),
};

export const applicationsApi = {
  apply: (applicantId: string, jobId: string, coverLetter?: string, applicantProfile?: any) =>
    apiCall<Application>('/applications/apply', {
      method: 'POST',
      body: JSON.stringify({ applicantId, jobId, coverLetter, applicantProfile }),
    }),
  
  getByStudent: (applicantId: string) =>
    apiCall<Application[]>(`/applications/student/${applicantId}`),
  
  getByJob: (jobId: string) =>
    apiCall<Application[]>(`/applications/job/${jobId}`),
  
  getByRecruiter: (recruiterId: string) =>
    apiCall<Application[]>(`/applications/recruiter/${recruiterId}`),
  
  getRecentByRecruiter: (recruiterId: string) =>
    apiCall<Array<{
      id: string;
      applicantName: string;
      applicantEmail: string;
      jobTitle: string;
      status: string;
      score: number;
      appliedAt: string;
    }>>(`/applications/recruiter/${recruiterId}/recent`),
  
  updateStatus: (applicationId: string, status: string, note?: string, changedBy?: string) =>
    apiCall<Application>(`/applications/${applicationId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, note, changedBy }),
    }),
};

export const recruiterApi = {
  getProfile: (userId: string) =>
    apiCall<{
      userId: string;
      company: string;
      companyDescription?: string;
      companyWebsite?: string;
      companyLocation?: string;
      companySize?: string;
      industry?: string;
      position?: string;
      department?: string;
      profileComplete: boolean;
    }>(`/recruiter/profile/${userId}`),
  
  updateProfile: (userId: string, data: any) =>
    apiCall<any>(`/recruiter/profile/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  getDashboard: (userId: string) =>
    apiCall<{
      profile: any;
      stats: {
        totalJobs: number;
        totalApplicants: number;
        selectedCount: number;
        rejectedCount: number;
        reviewingCount: number;
        pendingCount: number;
        avgScore: number;
      };
      recentApplications: Array<{
        id: string;
        applicantName: string;
        applicantEmail: string;
        jobTitle: string;
        status: string;
        score: number;
        appliedAt: string;
      }>;
    }>(`/recruiter/dashboard/${userId}`),
};

// Health check
export const healthCheck = () =>
  apiCall<{ status: string; message: string }>('/health');
