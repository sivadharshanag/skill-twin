// API Configuration
import { handleApiError, retryAsync, AppError } from '@/utils/errorHandler';
import { isValidDate, isFutureDate, sanitizeDate, validatePracticeSession, validateSkillData } from '@/utils/validation';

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

// Helper function for API requests with auth and error handling
export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  try {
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
    
    // Handle other HTTP errors
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw {
        response: {
          status: response.status,
          data: errorData,
        },
        message: errorData.message || `HTTP ${response.status}: ${response.statusText}`,
      };
    }
    
    return response;
  } catch (error) {
    // Transform and throw standardized error
    const appError = handleApiError(error);
    throw appError;
  }
};

// Types
export interface User {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  bio?: string;
  location?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  yearsOfExperience?: number;
  skills?: string[];
  experiences?: Array<{
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
  }>;
  projects?: Array<{
    name: string;
    description: string;
    techStack: string[];
    githubUrl: string;
    liveUrl: string;
  }>;
  education?: {
    degree: string;
    university: string;
    year: number;
    major: string;
  };
  certifications?: Array<{
    name: string;
    issuer: string;
    issueDate: string;
    expiryDate: string;
    credentialId: string;
    credentialUrl: string;
  }>;
  resumePath?: string;
  resumeUrl?: string;
  resumeFileName?: string;
  resumeAnalyzed?: boolean;
  githubUsername?: string;
  githubVerified?: boolean;
  githubStats?: {
    repos: number;
    followers: number;
    contributions: number;
  };
  githubAnalysis?: any;
  leetcodeUsername?: string;
  leetcodeVerified?: boolean;
  leetcodeStats?: any;
  onboarding: {
    completed: boolean;
    currentStep: number;
    targetRole: string;
    experienceLevel: 'beginner' | 'intermediate' | 'advanced';
    targetTimeline: '3months' | '6months' | '1year';
    targetDate?: Date;
    hoursPerDay: number;
    availableDays: string[];
    preferredTime: 'morning' | 'afternoon' | 'evening' | 'night';
    learningStyle: 'video' | 'reading' | 'projects' | 'mixed';
    focusArea: 'interview' | 'projects' | 'learning' | 'all';
  };
  learningTracks?: {
    goalTrack: {
      skills: string[];
      hoursPerDay: number;
      currentFocus: string;
    };
    personalTrack: {
      skills: string[];
      hoursPerDay: number;
      currentFocus: string;
    };
  };
  emailPreferences?: {
    dailyReminder: boolean;
    reminderTime: string;
    reminderDays: string[];
    weeklyReport: boolean;
    milestoneEmails: boolean;
    decayWarnings: boolean;
    motivationalEmails: boolean;
  };
  weeklyProgress?: {
    currentWeek: number;
    goalTrackHours: number;
    personalTrackHours: number;
    targetGoalHours: number;
    targetPersonalHours: number;
    sessionsCompleted: number;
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
export async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || error.message || `API Error: ${response.status}`);
    }

    return response.json();
  } catch (error: any) {
    // Re-throw with better error message extraction
    if (error.message) {
      throw error;
    }
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    if (error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw new Error('An unexpected error occurred');
  }
}

// User API
// Helper for FormData requests (file uploads)
const fetchWithAuthForm = async (url: string, formData: FormData) => {
  const token = getAuthToken();
  const headers: HeadersInit = {};
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(error.error || 'Upload failed');
  }
  
  return response.json();
};

export const userApi = {
  getProfile: (userId?: string) => 
    apiCall<User>(`/users/profile`),
  
  updateProfile: (userId: string, data: Partial<User>) =>
    apiCall<User>(`/users/profile`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return fetchWithAuthForm(`${API_BASE_URL}/users/avatar`, formData);
  },
  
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

  chat: (data: {
    message: string;
    skills?: any[];
    readinessScore?: number;
    context?: string;
  }) =>
    apiCall<{
      success: boolean;
      response: string;
    }>('/ai/chat', {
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

  // Legacy method - resume parsing is handled by ResumeUpload component
  parseResume: async (formData: FormData) => {
    return { success: false, data: null };
  },
};

// Jobs API
export interface Job {
  _id?: string;
  recruiterId: string;
  title: string;
  description: string;
  department?: string;
  requirements?: string | string[];
  requiredSkills: string[];
  skills?: string[];
  experienceLevel: 'fresher' | 'junior' | 'mid' | 'senior' | 'Entry Level';
  jobCategory?: string;
  location: string;
  type?: 'Full-time' | 'Contract' | 'Part-time' | 'Internship';
  employmentType?: 'Full-time' | 'Contract' | 'Part-time' | 'Internship';
  salary?: { min: number; max: number; currency: string };
  salaryMin?: number;
  salaryMax?: number;
  status: 'active' | 'closed' | 'draft' | 'open';
  applicantCount?: number;
  openings?: number;
  company: string | { name: string; logo?: string; website?: string };
  companyDescription?: string;
  applicationDeadline?: string;
  deadline?: string;
  createdAt?: string;
}

export interface Application {
  _id: string;
  applicantId: string;
  applicantName?: string;
  applicantEmail?: string;
  jobId: string | Job;
  coverLetter?: string;
  status: 'pending' | 'under_review' | 'selected' | 'rejected' | 'reviewing' | 'shortlisted' | 'interview' | 'hired';
  aiScore?: number;
  aiInsights?: {
    overallScore: number;
    skillMatch: number;
    githubScore?: number;
    leetcodeScore?: number;
    strengths: string[];
    gaps: string[];
    recommendation: 'select' | 'review' | 'reject';
    summary?: string;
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
  apply: (data: { jobId: string; studentId: string; coverLetter?: string; applicantName?: string; applicantEmail?: string; applicantProfile?: any }) =>
    apiCall<Application>('/applications/apply', {
      method: 'POST',
      body: JSON.stringify(data),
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
  
  // Interview scheduling
  scheduleInterview: (data: {
    applicationId: string;
    scheduledDate: string;
    interviewType: string;
    duration?: number;
    meetingLink?: string;
    notes?: string;
  }) =>
    apiCall<any>('/recruiter-interviews/schedule', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateInterview: (interviewId: string, data: any) =>
    apiCall<any>(`/recruiter-interviews/${interviewId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  getInterviews: (recruiterId: string) =>
    apiCall<{ interviews: any[] }>(`/recruiter-interviews?recruiterId=${recruiterId}`),
  
  // Talent pool
  addToTalentPool: (data: {
    candidateId: string;
    candidateName: string;
    candidateEmail: string;
    skills: string[];
    source?: string;
    notes?: string;
  }) =>
    apiCall<any>('/talent-pool', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getTalentPool: (recruiterId: string) =>
    apiCall<{ entries: any[]; stats: any; tags: string[] }>(`/talent-pool?recruiterId=${recruiterId}`),
  
  updateTalentPoolEntry: (entryId: string, data: any) =>
    apiCall<any>(`/talent-pool/${entryId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// Health check
export const healthCheck = () =>
  apiCall<{ status: string; message: string }>('/health');

// Onboarding API
export const onboardingApi = {
  getStatus: () =>
    apiCall<{
      completed: boolean;
      currentStep: number;
      onboarding: any;
    }>('/onboarding/status'),
  
  saveStep1: (data: {
    targetRole: string;
    experienceLevel: 'beginner' | 'intermediate' | 'advanced';
    targetTimeline: '3months' | '6months' | '1year';
    targetDate?: string;
  }) =>
    apiCall<{ success: boolean; currentStep: number }>('/onboarding/step1', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  saveStep2: (data: {
    skills?: string[];
    resumeUploaded?: boolean;
    githubConnected?: boolean;
  }) =>
    apiCall<{ success: boolean; currentStep: number }>('/onboarding/step2', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  saveStep3: (data: {
    hoursPerDay: number;
    availableDays: string[];
    preferredTime: 'morning' | 'afternoon' | 'evening' | 'night';
    unavailableDates?: string[];
  }) =>
    apiCall<{ success: boolean; currentStep: number }>('/onboarding/step3', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  saveStep4: (data: {
    learningStyle: 'video' | 'reading' | 'projects' | 'mixed';
    focusArea: 'interview' | 'projects' | 'learning' | 'all';
    difficultyProgression: 'gradual' | 'balanced' | 'challenging';
    emailPreferences?: {
      dailyReminder: boolean;
      reminderTime: string;
      weeklyReport: boolean;
      milestoneEmails: boolean;
      decayWarnings: boolean;
      motivationalEmails: boolean;
    };
  }) =>
    apiCall<{ success: boolean; currentStep: number }>('/onboarding/step4', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  saveStep5: (data: {
    goalSkills: string[];
    personalSkills: string[];
    targetCertifications?: string[];
    openToFreelancing?: boolean;
  }) =>
    apiCall<{ success: boolean; user: User }>('/onboarding/step5', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getRecommendedSkills: (role: string) =>
    apiCall<{
      essential: string[];
      recommended: string[];
      bonus: string[];
    }>(`/onboarding/recommended-skills/${encodeURIComponent(role)}`),
};

// Dashboard API
export const dashboardApi = {
  getDailyPlan: () =>
    apiCall<{
      availableToday: boolean;
      totalHours: number;
      goalHours: number;
      personalHours: number;
      message?: string;
      tasks: Array<{
        skill: string;
        activity: string;
        description: string;
        duration: number;
        track: 'goal' | 'personal';
        priority: 'high' | 'medium' | 'low';
      }>;
      focusTip: string;
      generatedAt: string;
    }>('/dashboard/daily-plan'),
  
  getWeeklyProgress: () =>
    apiCall<{
      weeklyData: Array<{
        date: string;
        day: string;
        goalTrackHours: number;
        personalTrackHours: number;
        totalHours: number;
        sessionsCompleted: number;
      }>;
      totals: {
        goalTrackHours: number;
        personalTrackHours: number;
        totalHours: number;
        sessionsCompleted: number;
      };
    }>('/dashboard/weekly-progress'),
  
  getSkillDecay: () =>
    apiCall<{
      count: number;
      skills: Array<{
        _id: string;
        name: string;
        mastery: number;
        category: string;
        daysSincePractice: number;
        lastPracticed: string;
        severity: 'high' | 'medium' | 'low';
      }>;
    }>('/dashboard/skill-decay'),
  
  getInterviewCountdown: () =>
    apiCall<{
      hasTarget: boolean;
      targetDate?: string;
      targetRole?: string;
      daysRemaining?: number;
      readinessPercentage?: number;
      status?: 'ready' | 'on-track' | 'at-risk' | 'overdue';
      message?: string;
      stats?: {
        totalSkills: number;
        strongSkills: number;
        developingSkills: number;
        weakSkills: number;
      };
    }>('/dashboard/interview-countdown'),
};

// Practice API
export const practiceApi = {
  startSession: (data: { skillId?: string; skillName?: string; mode?: string; duration?: number }) =>
    apiCall<{
      sessionId: string;
      skill: { _id: string; name: string; mastery: number; confidence: number; retention: number };
      mode: string;
      targetDuration: number;
      startedAt: string;
    }>('/practice/start', { method: 'POST', body: JSON.stringify(data) }),

  getChallenge: (data: { skillName: string; difficulty?: string; mode?: string }) =>
    apiCall<{
      challenge: {
        type: 'coding' | 'quiz';
        title?: string;
        description?: string;
        question?: string;
        options?: string[];
        correctIndex?: number;
        starterCode?: string;
        testCases?: Array<{ input: string; expectedOutput: string }>;
        hints?: string[];
        explanation?: string;
        solutionApproach?: string;
      };
      skill: string;
      difficulty: string;
      generatedAt: string;
    }>('/practice/challenge', { method: 'POST', body: JSON.stringify(data) }),

  submitAnswer: (data: {
    skillName: string;
    challengeType: string;
    challenge: any;
    userAnswer: string;
    expectedAnswer?: string;
  }) =>
    apiCall<{
      correct: boolean;
      score: number;
      feedback: string;
      hints: string[];
      explanation: string;
    }>('/practice/submit', { method: 'POST', body: JSON.stringify(data) }),

  completeSession: (data: {
    skillName: string;
    duration: number;
    correctAnswers: number;
    totalChallenges: number;
    mode: string;
    sessionId: string;
  }) =>
    apiCall<{
      success: boolean;
      skill: {
        name: string;
        mastery: number;
        confidence: number;
        retention: number;
        stability: number;
        status: string;
      };
      improvements: {
        mastery: number;
        confidence: number;
        retention: number;
        stability: number;
      };
      performance: {
        score: number;
        correct: number;
        total: number;
        duration: number;
      };
      aiFeedback: {
        summary: string;
        strengths: string[];
        improvements: string[];
        motivation: string;
        nextSteps: string;
      };
    }>('/practice/complete', { method: 'POST', body: JSON.stringify(data) }),

  getHistory: (skillName: string) =>
    apiCall<{
      skill: { name: string; mastery: number; lastPracticedAt: string };
      practiceHistory: Array<{
        date: string;
        duration: number;
        scoreImprovement: any;
        activityType: string;
        performanceScore: number;
      }>;
      recentActivities: any[];
    }>(`/practice/history/${encodeURIComponent(skillName)}`),
};

// Learning Guide API
export const learningApi = {
  getGuide: (skillName: string) =>
    apiCall<{
      skillName: string;
      resources: Array<{
        id: string;
        category: 'doc' | 'video' | 'interactive' | 'article' | 'cheatsheet';
        title: string;
        url: string;
        provider: string;
        difficulty: 'beginner' | 'intermediate' | 'advanced';
        estimatedMinutes: number;
        description: string;
        order: number;
      }>;
      isAIGenerated: boolean;
      progress: {
        completedResources: string[];
        totalTimeSpent: number;
        practiceUnlocked: boolean;
        learningPhaseComplete: boolean;
        resourceData: Record<string, {
          notes: string;
          isHelpful?: boolean;
          lastUpdated: string;
        }>;
      };
      skill: {
        mastery: number;
        confidence: number;
        status: string;
      } | null;
      stats: {
        totalResources: number;
        completedCount: number;
        totalEstimatedTime: number;
        remainingResources: number;
        recommendedMinResources: number;
        progressPercent: number;
      };
    }>(`/learning/${encodeURIComponent(skillName)}`),

  saveResourceData: (skillName: string, resourceId: string, data: { notes?: string; isHelpful?: boolean }) =>
    apiCall<{ success: boolean; resourceData: any }>('/learning/resource-data', {
      method: 'POST',
      body: JSON.stringify({ skillName, resourceId, ...data }),
    }),

  completeResource: (skillName: string, resourceId: string, resourceTitle: string, minutesSpent: number) =>
    apiCall<{
      success: boolean;
      progress: any;
      practiceUnlocked: boolean;
    }>('/learning/complete-resource', {
      method: 'POST',
      body: JSON.stringify({ skillName, resourceId, resourceTitle, minutesSpent }),
    }),

  uncompleteResource: (skillName: string, resourceId: string) =>
    apiCall<{
      success: boolean;
      progress: any;
    }>('/learning/uncomplete-resource', {
      method: 'POST',
      body: JSON.stringify({ skillName, resourceId }),
    }),

  unlockPractice: (skillName: string) =>
    apiCall<{
      success: boolean;
      message: string;
      progress: any;
    }>('/learning/unlock-practice', {
      method: 'POST',
      body: JSON.stringify({ skillName }),
    }),

  getPracticeStatus: (skillName: string) =>
    apiCall<{
      practiceUnlocked: boolean;
      completedResources: number;
      totalTimeSpent: number;
      message: string;
    }>(`/learning/practice-status/${encodeURIComponent(skillName)}`),

  getSupportedSkills: () =>
    apiCall<{ skills: string[] }>('/learning/supported/skills'),

  getAllProgress: () =>
    apiCall<{
      progress: Array<{
        skillName: string;
        completedCount: number;
        totalTimeSpent: number;
        practiceUnlocked: boolean;
        learningPhaseComplete: boolean;
      }>;
    }>('/learning/progress/all'),
};

/**
 * Integration API
 */
export const integrationApi = {
  // Get integration status
  getStatus: () =>
    apiCall<{
      github: {
        connected: boolean;
        username: string | null;
        stats: any;
        lastSynced: string | null;
      };
      leetcode: {
        connected: boolean;
        username: string | null;
        stats: any;
        lastSynced: string | null;
      };
    }>('/integration/status'),

  // GitHub (username-based for local dev, OAuth for production)
  connectGitHub: (username: string) =>
    apiCall<{
      message: string;
      github: any;
    }>('/integration/github/connect-token', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),

  disconnectGitHub: () =>
    apiCall<{ message: string }>('/integration/github', {
      method: 'DELETE',
    }),

  syncGitHub: () =>
    apiCall<{
      message: string;
      contributions: number;
      currentStreak: number;
    }>('/integration/github/sync', {
      method: 'POST',
    }),

  // LeetCode
  connectLeetCode: (username: string) =>
    apiCall<{
      message: string;
      leetcode: any;
    }>('/integration/leetcode/connect', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),

  disconnectLeetCode: () =>
    apiCall<{ message: string }>('/integration/leetcode', {
      method: 'DELETE',
    }),

  syncLeetCode: () =>
    apiCall<{
      message: string;
      problemsSolved: number;
      currentStreak: number;
    }>('/integration/leetcode/sync', {
      method: 'POST',
    }),
};

// Course API
export const courseApi = {
  getAllCourses: (params?: { category?: string; difficulty?: string; search?: string }) =>
    apiCall<{ success: boolean; count: number; data: any[] }>(
      `/courses${params ? `?${new URLSearchParams(params as any).toString()}` : ''}`
    ),

  getCourseBySlug: (slug: string) =>
    apiCall<{ success: boolean; data: { course: any; enrollment: any } }>(`/courses/${slug}`),

  getRecommendations: () =>
    apiCall<{
      success: boolean;
      data: {
        recommendations: Array<{
          course: any;
          score: number;
          reasons: string[];
          matchedSkills: string[];
        }>;
        basedOn: {
          targetRole: string;
          skillsFromRoadmap: string[];
          experienceLevel: string;
        };
      };
    }>('/courses/recommendations'),

  analyzeLoad: (slug: string) =>
    apiCall<{
      success: boolean;
      data: {
        analysis: any;
        prerequisites: any;
        optimalStartWeek: number;
        timelineIntegration: any[];
        canEnroll: boolean;
        shouldWarn: boolean;
      };
    }>(`/courses/${slug}/analyze-load`, { method: 'POST' }),

  enrollInCourse: (slug: string, data: { startWeek?: number; acceptWarning?: boolean; weeklyHoursCommitted?: number }) =>
    apiCall<{ success: boolean; message: string; data: any }>(`/courses/${slug}/enroll`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMyEnrollments: () =>
    apiCall<{ success: boolean; data: any[] }>('/courses/user/enrollments'),

  updateProgress: (enrollmentId: string, moduleWeek: number) =>
    apiCall<{ success: boolean; data: any }>(`/courses/enrollments/${enrollmentId}/progress`, {
      method: 'PUT',
      body: JSON.stringify({ moduleWeek }),
    }),

  getCategories: () =>
    apiCall<{ success: boolean; data: Array<{ category: string; count: number }> }>('/courses/categories'),
};

// Quiz API
export const quizApi = {
  getQuizzesForCourse: (courseId: string) =>
    apiCall<{ success: boolean; data: any[] }>(`/quizzes/course/${courseId}`),

  getQuiz: (quizId: string) =>
    apiCall<{ success: boolean; data: any }>(`/quizzes/${quizId}`),

  startQuiz: (quizId: string) =>
    apiCall<{ success: boolean; data: any }>(`/quizzes/${quizId}/start`, { method: 'POST' }),

  submitQuiz: (quizId: string, answers: any[], totalTimeSpent: number) =>
    apiCall<{ success: boolean; data: any }>(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers, totalTimeSpent }),
    }),

  getMyAttempts: (courseId?: string) =>
    apiCall<{ success: boolean; data: any[] }>(
      `/quizzes/attempts/my-attempts${courseId ? `?courseId=${courseId}` : ''}`
    ),

  getAttemptDetails: (attemptId: string) =>
    apiCall<{ success: boolean; data: any }>(`/quizzes/attempts/${attemptId}`),
};

// Skill Quiz API (AI-powered quizzes for practice sessions)
export interface SkillQuizQuestion {
  _id: string;
  question: string;
  type: 'multiple-choice' | 'true-false' | 'fill-blank' | 'code-output';
  options: string[];
  correctAnswer?: number;
  userAnswer?: number | null;
  isCorrect?: boolean;
  explanation?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeSpent?: number;
}

export interface SkillQuizAttempt {
  attemptId: string;
  skillName: string;
  courseName?: string;
  weekTopic?: string;
  questions: SkillQuizQuestion[];
  totalQuestions: number;
  attemptNumber: number;
  experienceLevel: string;
  difficulty: string;
}

export interface SkillQuizResult {
  attemptId: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  totalTimeSpent: number;
  averageTimePerQuestion: number;
  aiFeedback?: {
    summary: string;
    strengths: string[];
    areasToImprove: string[];
    recommendedTopics: string[];
    encouragement: string;
  };
  questions: SkillQuizQuestion[];
  attemptNumber: number;
}

export interface SkillQuizHistoryItem {
  _id: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  totalTimeSpent: number;
  completedAt: string;
  attemptNumber: number;
  aiFeedback?: any;
}

export const skillQuizApi = {
  // Generate a new AI-powered quiz
  generate: (data: {
    skillName: string;
    courseId?: string;
    courseName?: string;
    weekNumber?: number;
    weekTopic?: string;
    taskId?: string;
    questionCount?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
  }) =>
    apiCall<{ success: boolean; data: SkillQuizAttempt }>('/skill-quiz/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Submit answer for a single question
  submitAnswer: (data: {
    attemptId: string;
    questionId: string;
    answer: number;
    timeSpent: number;
  }) =>
    apiCall<{
      success: boolean;
      data: {
        isCorrect: boolean;
        correctAnswer: number;
        explanation: string;
      };
    }>('/skill-quiz/answer', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Submit complete quiz
  submit: (data: {
    attemptId: string;
    answers?: Array<{ questionId: string; answer: number; timeSpent: number }>;
    totalTimeSpent: number;
  }) =>
    apiCall<{ success: boolean; data: SkillQuizResult }>('/skill-quiz/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Get quiz history for a skill
  getHistory: (skillName: string, params?: { limit?: number; courseId?: string; weekNumber?: number }) =>
    apiCall<{
      success: boolean;
      data: {
        attempts: SkillQuizHistoryItem[];
        totalAttempts: number;
        bestScore: number;
        bestAttemptId: string | null;
      };
    }>(`/skill-quiz/history/${encodeURIComponent(skillName)}${
      params ? `?${new URLSearchParams(params as any).toString()}` : ''
    }`),

  // Get specific attempt details
  getAttempt: (attemptId: string) =>
    apiCall<{ success: boolean; data: any }>(`/skill-quiz/attempt/${attemptId}`),

  // Get user's quiz stats
  getStats: () =>
    apiCall<{
      success: boolean;
      data: {
        totalQuizzes: number;
        totalQuestions: number;
        totalCorrect: number;
        avgPercentage: number;
        totalTimeSpent: number;
        passedCount: number;
        skillsPracticed: number;
        passRate: number;
        recentAttempts: any[];
      };
    }>('/skill-quiz/stats'),
};

// Placement Preparation API
export const placementPrepApi = {
  // Get all DSA categories
  getDSACategories: () =>
    apiCall<{
      success: boolean;
      data: Array<{
        id: string;
        name: string;
        icon: string;
        description: string;
        topicsCount: number;
        topics: Array<{
          id: string;
          name: string;
          difficulty: string;
          timeComplexity: string;
        }>;
      }>;
    }>('/placement/dsa/categories'),

  // Get specific DSA topic with visualization data
  getDSATopic: (categoryId: string, topicId: string) =>
    apiCall<{
      success: boolean;
      data: {
        id: string;
        name: string;
        category: string;
        categoryId: string;
        difficulty: string;
        timeComplexity: string;
        spaceComplexity: string;
        description: string;
        steps: Array<{
          step: number;
          title: string;
          description: string;
          code: string;
          visualization: any;
        }>;
        fullCode: string;
      };
    }>(`/placement/dsa/topic/${categoryId}/${topicId}`),

  // Save DSA learning progress
  saveDSAProgress: (data: {
    topicId: string;
    topicName: string;
    category: string;
    mode: string;
    timeSpent: number;
    stepsCompleted: number;
    totalSteps: number;
  }) =>
    apiCall<{
      success: boolean;
      data: {
        dsaOverallScore: number;
        dsaTopicsCompleted: number;
        currentStreak: number;
      };
    }>('/placement/dsa/progress', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Get user's DSA progress
  getDSAUserProgress: () =>
    apiCall<{
      success: boolean;
      data: Array<{
        id: string;
        name: string;
        icon: string;
        topics: Array<{
          id: string;
          name: string;
          difficulty: string;
          masteryLevel: string;
          conceptClarity: number;
          visualLearnsCompleted: number;
          lastPracticed: string | null;
        }>;
      }>;
    }>('/placement/dsa/user-progress'),

  // Get all aptitude categories
  getAptitudeCategories: () =>
    apiCall<{
      success: boolean;
      data: Array<{
        id: string;
        name: string;
        icon: string;
        subcategories: Array<{
          id: string;
          name: string;
          questionsCount: number;
        }>;
      }>;
    }>('/placement/aptitude/categories'),

  // Generate aptitude test
  generateAptitudeTest: (data: {
    categoryId: string;
    subcategoryId?: string;
    questionCount?: number;
  }) =>
    apiCall<{
      success: boolean;
      data: {
        testId: string;
        category: string;
        subcategory: string;
        questions: Array<{
          id: string;
          question: string;
          options: string[];
        }>;
        totalQuestions: number;
        timeLimit: number;
      };
    }>('/placement/aptitude/generate-test', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Submit aptitude test
  submitAptitudeTest: (data: {
    categoryId: string;
    subcategoryId?: string;
    answers: Array<{
      questionId: string;
      answer: number;
      timeSpent: number;
    }>;
    totalTimeSpent: number;
  }) =>
    apiCall<{
      success: boolean;
      data: {
        testId: string;
        correctCount: number;
        totalQuestions: number;
        percentage: number;
        passed: boolean;
        answers: Array<{
          questionId: string;
          question: string;
          options: string[];
          correctAnswer: number;
          userAnswer: number;
          isCorrect: boolean;
          timeSpent: number;
          explanation: string;
          shortcutMethod: string;
        }>;
      };
    }>('/placement/aptitude/submit-test', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Get overall placement progress
  getProgress: () =>
    apiCall<{
      success: boolean;
      data: {
        dsaOverallScore: number;
        dsaTopicsCompleted: number;
        dsaTotalPracticeTime: number;
        dsaProgress: any[];
        aptitudeOverallScore: number;
        aptitudeTestsTaken: number;
        aptitudeProgress: any[];
        interviewReadinessScore: number;
        currentStreak: number;
        longestStreak: number;
        weakDSATopics: string[];
        weakAptitudeCategories: string[];
        recentTests: any[];
      };
    }>('/placement/progress'),
};

// Analytics API - Centralized analytics endpoints
export const analyticsApi = {
  // Get comprehensive overview dashboard data
  getOverview: () =>
    apiCall<{
      readinessScore: number;
      riskLevel: 'low' | 'medium' | 'high';
      totalLearningHours: number;
      skillStats: {
        total: number;
        strong: number;
        developing: number;
        weak: number;
      };
      skillBreakdown: Array<{
        category: string;
        count: number;
        averageMastery: number;
      }>;
      practiceStats: {
        currentStreak: number;
        totalSessions: number;
        recentSessions: number;
        averageSessionDuration: number;
      };
      timeDistribution: {
        totalMinutes: number;
        coding: number;
        learning: number;
        quizzes: number;
        other: number;
      };
      learningVelocity: {
        skillsImprovedLast30Days: number;
        averageMasteryGain: number;
      };
      topSkills: Array<{
        name: string;
        mastery: number;
        category: string;
        status: string;
      }>;
      skillsNeedingAttention: Array<{
        name: string;
        mastery: number;
        category: string;
        status: string;
        daysSinceLastPractice: number;
      }>;
      generatedAt: string;
    }>('/analytics/overview'),

  // Get detailed skill breakdown by category/technology
  getSkillBreakdown: () =>
    apiCall<{
      categories: Array<{
        name: string;
        count: number;
        avgMastery: number;
      }>;
      technologies: Array<{
        name: string;
        mastery: number;
        stability: number;
        confidence: number;
        retention: number;
        status: string;
        practiceCount: number;
      }>;
      statusDistribution: {
        strong: number;
        developing: number;
        weak: number;
      };
    }>('/analytics/skill-breakdown'),
};

// Generic API client for simple requests
export const api = {
  get: async (endpoint: string) => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`);
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return response.json();
  },
  
  post: async (endpoint: string, data?: any) => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return response.json();
  },
  
  put: async (endpoint: string, data?: any) => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return response.json();
  },
  
  delete: async (endpoint: string) => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return response.json();
  },
};

// AI Context API
export const aiContextApi = {
  // Get complete AI context (auto-refreshes if stale)
  get: () =>
    apiCall<{
      success: boolean;
      context: any;
      lastUpdated: string;
    }>('/ai-context'),

  // Force full sync of AI context from all data sources
  sync: () =>
    apiCall<{
      success: boolean;
      message: string;
      sections: string[];
    }>('/ai-context/sync', {
      method: 'POST',
    }),

  // Get formatted prompt string for AI
  getPrompt: () =>
    apiCall<{
      success: boolean;
      prompt: string;
    }>('/ai-context/prompt'),

  // Record AI question for continuity
  recordQuestion: (question: string, context: string) =>
    apiCall<{
      success: boolean;
      message: string;
    }>('/ai-context/record-question', {
      method: 'POST',
      body: JSON.stringify({ question, context }),
    }),
};

// Regulation Engine API
export const regulationApi = {
  // Check practice mode eligibility
  checkPracticeEligibility: (mode: string, skillName?: string) =>
    apiCall<{
      success: boolean;
      mode: string;
      allowed: boolean;
      reason?: string;
      message?: string;
      requirements?: any;
      actionable?: string;
      robotMessage?: string;
    }>(`/regulation/practice-eligibility/${mode}${skillName ? `?skillName=${encodeURIComponent(skillName)}` : ''}`),

  // Check roadmap progression
  checkRoadmapProgression: (weekNumber: number) =>
    apiCall<{
      success: boolean;
      weekNumber: number;
      allowed: boolean;
      reason?: string;
      message?: string;
      requirements?: any;
      actionable?: string;
      robotMessage?: string;
    }>(`/regulation/roadmap-progression/${weekNumber}`),

  // Get adaptive difficulty recommendation
  adaptDifficulty: (skillName: string, currentDifficulty?: string) =>
    apiCall<{
      success: boolean;
      skillName: string;
      difficulty: string;
      reason: string;
      message?: string;
      warmUpRequired?: boolean;
      robotMessage?: string;
    }>('/regulation/adapt-difficulty', {
      method: 'POST',
      body: JSON.stringify({ skillName, currentDifficulty }),
    }),

  // Check feature access
  checkFeatureAccess: (featureName: string) =>
    apiCall<{
      success: boolean;
      feature: string;
      allowed: boolean;
      reason?: string;
      message?: string;
      requirements?: any;
      robotMessage?: string;
    }>(`/regulation/feature-access/${featureName}`),

  // Get intervention message
  getInterventionMessage: (context?: string) =>
    apiCall<{
      success: boolean;
      priority: 'high' | 'medium' | 'low';
      type: string;
      message: string;
      action?: string;
      robotMessage?: string;
      skills?: string[];
    }>(`/regulation/intervention-message${context ? `?context=${context}` : ''}`),

  // Get regulation dashboard status
  getDashboard: () =>
    apiCall<{
      success: boolean;
      regulation: {
        timedPractice: { available: boolean; reason?: string; message?: string };
        interviewSimulation: { available: boolean; reason?: string; message?: string };
        internshipApplications: { available: boolean; reason?: string; message?: string };
        intervention: {
          priority: string;
          type: string;
          message: string;
          robotMessage?: string;
        };
        timestamp: string;
      };
    }>('/regulation/dashboard'),
};

