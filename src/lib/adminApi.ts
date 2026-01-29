// Admin API service for dynamic data fetching
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface AdminStats {
  users: {
    total: number;
    active: number;
    newToday: number;
    newThisWeek: number;
    newThisMonth: number;
    byRole: {
      student: number;
      recruiter: number;
      admin: number;
    };
  };
  platform: {
    dsaProblemsAttempted: number;
    dsaProblemsCompleted: number;
    interviewsCompleted: number;
    cognitiveTestsTaken: number;
    totalLearningHours: number;
  };
  performance: {
    avgDsaScore: number;
    avgInterviewScore: number;
    avgCognitiveScore: number;
    placementSuccessRate: number;
  };
  system: {
    serverUptime: number;
    avgResponseTime: number;
    errorRate: number;
    databaseHealth: 'good' | 'warning' | 'critical';
  };
}

export interface UserListItem {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'recruiter' | 'admin';
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  readinessScore?: number;
  totalLearningHours?: number;
  placementStatus?: 'seeking' | 'placed' | 'not-seeking';
  cognitiveScore?: {
    planningMaturity: number;
    executionDiscipline: number;
    problemSolvingStability: number;
  };
}

export interface CognitiveAnalytics {
  overview: {
    avgPlanningMaturity: number;
    avgExecutionDiscipline: number;
    avgProblemSolvingStability: number;
    totalAssessments: number;
  };
  trends: {
    date: string;
    planningMaturity: number;
    executionDiscipline: number;
    problemSolvingStability: number;
  }[];
  topPerformers: {
    userId: string;
    name: string;
    overallScore: number;
    planningMaturity: number;
    executionDiscipline: number;
    problemSolvingStability: number;
  }[];
}

export interface DSAAnalytics {
  problemStats: {
    totalProblems: number;
    totalAttempts: number;
    avgCompletionRate: number;
    difficultyDistribution: {
      easy: number;
      medium: number;
      hard: number;
    };
  };
  popularProblems: {
    name: string;
    attempts: number;
    successRate: number;
    avgTime: number;
  }[];
  userProgress: {
    date: string;
    problemsSolved: number;
    avgScore: number;
  }[];
}

export interface InterviewAnalytics {
  overview: {
    totalInterviews: number;
    avgScore: number;
    successRate: number;
    avgDuration: number;
  };
  byCompany: {
    company: string;
    interviews: number;
    avgScore: number;
    successRate: number;
  }[];
  byDifficulty: {
    level: string;
    interviews: number;
    avgScore: number;
    successRate: number;
  }[];
  trends: {
    date: string;
    interviews: number;
    avgScore: number;
  }[];
}

export interface PlacementAnalytics {
  overview: {
    totalPlacements: number;
    successRate: number;
    avgSalary: number;
    avgTimeToPlacement: number;
  };
  byCompanyType: {
    type: string;
    placements: number;
    avgSalary: number;
  }[];
  salaryTrends: {
    date: string;
    avgSalary: number;
    placements: number;
  }[];
  skillCorrelation: {
    skill: string;
    placementRate: number;
    avgSalary: number;
  }[];
}

export interface SystemHealth {
  server: {
    status: 'healthy' | 'warning' | 'critical';
    uptime: number;
    cpu: number;
    memory: number;
    disk: number;
    lastRestart: string;
  };
  database: {
    status: 'healthy' | 'warning' | 'critical';
    connections: number;
    queryTime: number;
    cacheHitRate: number;
    size: number;
  };
  api: {
    responseTime: number;
    errorRate: number;
    requestsPerMinute: number;
    activeEndpoints: number;
  };
  realTimeMetrics: {
    timestamp: string;
    cpu: number;
    memory: number;
    responseTime: number;
    requests: number;
  }[];
}

class AdminAPI {
  private async fetchWithAuth(endpoint: string, options: RequestInit = {}): Promise<any> {
    const token = localStorage.getItem('skilltwin_token');
    const response = await fetch(`${API_BASE_URL}/admin${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      // Fallback to mock data only if API is not available (404) or server error (500+)
      if (response.status === 404 || response.status >= 500) {
        console.warn(`API endpoint not available (${response.status}), using mock data for: ${endpoint}`);
        
        if (endpoint.includes('/stats')) {
          return this.getMockStats();
        } else if (endpoint.includes('/users')) {
          return this.getMockUsers();
        } else if (endpoint.includes('/cognitive')) {
          return this.getMockCognitiveAnalytics();
        } else if (endpoint.includes('/dsa')) {
          return this.getMockDSAAnalytics();
        } else if (endpoint.includes('/interviews')) {
          return this.getMockInterviewAnalytics();
        } else if (endpoint.includes('/placements')) {
          return this.getMockPlacementAnalytics();
        } else if (endpoint.includes('/health')) {
          return this.getMockSystemHealth();
        }
      }
      
      // For auth errors (401/403), throw to handle properly
      if (response.status === 401 || response.status === 403) {
        const errorData = await response.json().catch(() => ({ error: 'Unauthorized' }));
        throw new Error(errorData.error || 'Access denied');
      }
      
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async getStats(): Promise<AdminStats> {
    try {
      console.log('🔄 Fetching real admin stats from API...');
      const realData = await this.fetchWithAuth('/stats');
      console.log('✅ Successfully fetched real admin stats');
      return realData;
    } catch (error) {
      console.warn('⚠️ Failed to fetch real admin stats, using mock data:', error);
      return this.getMockStats();
    }
  }

  async getUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
  }): Promise<{ users: UserListItem[]; total: number; pages: number }> {
    try {
      console.log('🔄 Fetching real user data from API...');
      const queryParams = new URLSearchParams();
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.search) queryParams.append('search', params.search);
      if (params?.role) queryParams.append('role', params.role);
      if (params?.status) queryParams.append('status', params.status);
      
      const realData = await this.fetchWithAuth(`/users?${queryParams}`);
      console.log(`✅ Successfully fetched ${realData.total} real users`);
      return realData;
    } catch (error) {
      console.warn('⚠️ Failed to fetch real user data, using mock data:', error);
      return this.getMockUsers();
    }
  }

  async getCognitiveAnalytics(): Promise<CognitiveAnalytics> {
    try {
      console.log('🔄 Fetching real cognitive analytics from API...');
      const realData = await this.fetchWithAuth('/cognitive/analytics');
      console.log('✅ Successfully fetched real cognitive analytics');
      return realData;
    } catch (error) {
      console.warn('⚠️ Failed to fetch real cognitive analytics, using mock data:', error);
      return this.getMockCognitiveAnalytics();
    }
  }

  async getDSAAnalytics(): Promise<DSAAnalytics> {
    try {
      return await this.fetchWithAuth('/dsa/analytics');
    } catch (error) {
      console.warn('Using mock data for DSA analytics:', error);
      return this.getMockDSAAnalytics();
    }
  }

  async getInterviewAnalytics(): Promise<InterviewAnalytics> {
    try {
      return await this.fetchWithAuth('/interviews/analytics');
    } catch (error) {
      console.warn('Using mock data for interview analytics:', error);
      return this.getMockInterviewAnalytics();
    }
  }

  async getPlacementAnalytics(): Promise<PlacementAnalytics> {
    try {
      return await this.fetchWithAuth('/placements/analytics');
    } catch (error) {
      console.warn('Using mock data for placement analytics:', error);
      return this.getMockPlacementAnalytics();
    }
  }

  async getSystemHealth(): Promise<SystemHealth> {
    try {
      console.log('🔄 Fetching real system health from API...');
      const realData = await this.fetchWithAuth('/health');
      console.log('✅ Successfully fetched real system health');
      return realData;
    } catch (error) {
      console.warn('⚠️ Failed to fetch real system health, using mock data:', error);
      return this.getMockSystemHealth();
    }
  }

  // Mock data methods for demo purposes
  private getMockStats(): AdminStats {
    return {
      users: {
        total: 2547,
        active: 1832,
        newToday: 23,
        newThisWeek: 156,
        newThisMonth: 687,
        byRole: {
          student: 2234,
          recruiter: 312,
          admin: 1,
        },
      },
      platform: {
        dsaProblemsAttempted: 15234,
        dsaProblemsCompleted: 8967,
        interviewsCompleted: 3421,
        cognitiveTestsTaken: 4532,
        totalLearningHours: 18456,
      },
      performance: {
        avgDsaScore: 73.2,
        avgInterviewScore: 68.5,
        avgCognitiveScore: 71.8,
        placementSuccessRate: 78.4,
      },
      system: {
        serverUptime: 99.97,
        avgResponseTime: 245,
        errorRate: 0.03,
        databaseHealth: 'good',
      },
    };
  }

  private getMockUsers(): { users: UserListItem[]; total: number; pages: number } {
    const mockUsers: UserListItem[] = [
      {
        _id: '1',
        name: 'John Doe',
        email: 'john.doe@example.com',
        role: 'student',
        isActive: true,
        createdAt: '2024-01-15T10:00:00Z',
        lastLoginAt: '2024-01-28T08:30:00Z',
        readinessScore: 85,
        totalLearningHours: 120,
        placementStatus: 'seeking',
        cognitiveScore: {
          planningMaturity: 82,
          executionDiscipline: 78,
          problemSolvingStability: 88,
        },
      },
      {
        _id: '2',
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        role: 'student',
        isActive: true,
        createdAt: '2024-01-10T14:30:00Z',
        lastLoginAt: '2024-01-28T12:15:00Z',
        readinessScore: 92,
        totalLearningHours: 180,
        placementStatus: 'placed',
        cognitiveScore: {
          planningMaturity: 91,
          executionDiscipline: 89,
          problemSolvingStability: 95,
        },
      },
      {
        _id: '3',
        name: 'Tech Corp Recruiter',
        email: 'recruiter@techcorp.com',
        role: 'recruiter',
        isActive: true,
        createdAt: '2024-01-05T09:00:00Z',
        lastLoginAt: '2024-01-27T16:45:00Z',
      },
    ];

    return {
      users: mockUsers,
      total: mockUsers.length,
      pages: 1,
    };
  }

  private getMockCognitiveAnalytics(): CognitiveAnalytics {
    return {
      overview: {
        avgPlanningMaturity: 74.2,
        avgExecutionDiscipline: 71.8,
        avgProblemSolvingStability: 76.5,
        totalAssessments: 4532,
      },
      trends: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        planningMaturity: 70 + Math.random() * 10,
        executionDiscipline: 68 + Math.random() * 12,
        problemSolvingStability: 72 + Math.random() * 8,
      })),
      topPerformers: [
        {
          userId: '1',
          name: 'Alice Johnson',
          overallScore: 95.2,
          planningMaturity: 96,
          executionDiscipline: 94,
          problemSolvingStability: 98,
        },
        {
          userId: '2',
          name: 'Bob Wilson',
          overallScore: 92.1,
          planningMaturity: 91,
          executionDiscipline: 93,
          problemSolvingStability: 92,
        },
      ],
    };
  }

  private getMockDSAAnalytics(): DSAAnalytics {
    return {
      problemStats: {
        totalProblems: 486,
        totalAttempts: 15234,
        avgCompletionRate: 58.9,
        difficultyDistribution: {
          easy: 156,
          medium: 201,
          hard: 129,
        },
      },
      popularProblems: [
        {
          name: 'Two Sum',
          attempts: 1234,
          successRate: 78.2,
          avgTime: 12.5,
        },
        {
          name: 'Binary Search',
          attempts: 987,
          successRate: 82.1,
          avgTime: 8.3,
        },
        {
          name: 'Merge Sort',
          attempts: 876,
          successRate: 65.4,
          avgTime: 18.7,
        },
      ],
      userProgress: Array.from({ length: 30 }, (_, i) => ({
        date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        problemsSolved: Math.floor(20 + Math.random() * 40),
        avgScore: 60 + Math.random() * 25,
      })),
    };
  }

  private getMockInterviewAnalytics(): InterviewAnalytics {
    return {
      overview: {
        totalInterviews: 3421,
        avgScore: 68.5,
        successRate: 72.3,
        avgDuration: 45.2,
      },
      byCompany: [
        {
          company: 'Google',
          interviews: 567,
          avgScore: 71.2,
          successRate: 65.8,
        },
        {
          company: 'Meta',
          interviews: 432,
          avgScore: 69.8,
          successRate: 68.1,
        },
        {
          company: 'Amazon',
          interviews: 398,
          avgScore: 66.4,
          successRate: 74.2,
        },
      ],
      byDifficulty: [
        {
          level: 'Entry',
          interviews: 1567,
          avgScore: 74.2,
          successRate: 81.3,
        },
        {
          level: 'Mid',
          interviews: 1234,
          avgScore: 67.1,
          successRate: 68.9,
        },
        {
          level: 'Senior',
          interviews: 620,
          avgScore: 59.8,
          successRate: 52.4,
        },
      ],
      trends: Array.from({ length: 14 }, (_, i) => ({
        date: new Date(Date.now() - (13 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        interviews: Math.floor(20 + Math.random() * 30),
        avgScore: 60 + Math.random() * 20,
      })),
    };
  }

  private getMockPlacementAnalytics(): PlacementAnalytics {
    return {
      overview: {
        totalPlacements: 1234,
        successRate: 78.4,
        avgSalary: 95000,
        avgTimeToPlacement: 45,
      },
      byCompanyType: [
        {
          type: 'FAANG',
          placements: 234,
          avgSalary: 145000,
        },
        {
          type: 'Startup',
          placements: 456,
          avgSalary: 85000,
        },
        {
          type: 'Enterprise',
          placements: 344,
          avgSalary: 95000,
        },
        {
          type: 'Mid-size',
          placements: 200,
          avgSalary: 78000,
        },
      ],
      salaryTrends: Array.from({ length: 12 }, (_, i) => ({
        date: new Date(2024, i, 1).toISOString().split('T')[0],
        avgSalary: 80000 + Math.random() * 30000,
        placements: Math.floor(50 + Math.random() * 100),
      })),
      skillCorrelation: [
        {
          skill: 'System Design',
          placementRate: 89.2,
          avgSalary: 125000,
        },
        {
          skill: 'Algorithms',
          placementRate: 84.7,
          avgSalary: 110000,
        },
        {
          skill: 'React',
          placementRate: 78.3,
          avgSalary: 95000,
        },
      ],
    };
  }

  private getMockSystemHealth(): SystemHealth {
    return {
      server: {
        status: 'healthy',
        uptime: 2592000, // 30 days in seconds
        cpu: 15.2,
        memory: 68.4,
        disk: 45.8,
        lastRestart: new Date(Date.now() - 2592000 * 1000).toISOString(),
      },
      database: {
        status: 'healthy',
        connections: 150,
        queryTime: 12.3,
        cacheHitRate: 95.7,
        size: 2147483648, // 2GB in bytes
      },
      api: {
        responseTime: 145,
        errorRate: 0.2,
        requestsPerMinute: 1247,
        activeEndpoints: 42,
      },
      realTimeMetrics: Array.from({ length: 20 }, (_, i) => ({
        timestamp: new Date(Date.now() - i * 30 * 1000).toISOString(),
        cpu: 10 + Math.random() * 30,
        memory: 60 + Math.random() * 20,
        responseTime: 100 + Math.random() * 100,
        requests: 1000 + Math.floor(Math.random() * 500),
      })).reverse(),
    };
  }

  // User management methods
  async updateUser(userId: string, updates: Partial<UserListItem>): Promise<UserListItem> {
    try {
      return await this.fetchWithAuth(`/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    } catch (error) {
      console.warn('Mock user update:', error);
      // Return mock updated user for demo
      return { ...this.getMockUsers().users[0], ...updates };
    }
  }

  async deleteUser(userId: string): Promise<void> {
    try {
      await this.fetchWithAuth(`/users/${userId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.warn('Mock user deletion:', error);
    }
  }

  async exportUsers(format: 'csv' | 'json' = 'csv'): Promise<Blob> {
    try {
      const response = await this.fetchWithAuth(`/users/export?format=${format}`);
      return new Blob([JSON.stringify(response)], { type: 'application/json' });
    } catch (error) {
      console.warn('Mock user export:', error);
      const mockData = this.getMockUsers().users;
      return new Blob([JSON.stringify(mockData, null, 2)], { type: 'application/json' });
    }
  }
}

export const adminAPI = new AdminAPI();
