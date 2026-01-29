import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'recruiter' | 'admin';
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
    lastActivityDate?: string;
  };
  resumeAnalyzed?: boolean;
  githubUsername?: string;
  githubVerified: boolean;
  githubStats?: {
    repos: number;
    followers: number;
    contributions: number;
  };
  leetcodeUsername?: string;
  leetcodeVerified: boolean;
  leetcodeStats?: {
    solved: number;
    easy: number;
    medium: number;
    hard: number;
    ranking: number;
  };
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithToken: (authToken: string) => Promise<void>;
  signup: (name: string, email: string, password: string, role: 'student' | 'recruiter') => Promise<void>;
  logout: () => void;
  verifyToken: () => Promise<boolean>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const verifyTokenAndLoadUser = async (authToken: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Check if this is the admin email
        const isAdminEmail = data.user?.email?.toLowerCase() === 'sivadharshana1312@gmail.com';
        
        // Set admin role if it's the admin email
        if (isAdminEmail) {
          console.log('🔑 Admin role assigned via token verification for:', data.user.email);
          data.user.role = 'admin';
        }
        
        setUser(data.user);
        setToken(authToken);
      } else {
        // Token is invalid, clear it
        localStorage.removeItem('skilltwin_token');
        setToken(null);
        setUser(null);
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      localStorage.removeItem('skilltwin_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('skilltwin_token');
    if (savedToken) {
      verifyTokenAndLoadUser(savedToken);
    } else {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      // Check if this is the admin email
      const isAdminEmail = email.toLowerCase() === 'sivadharshana1312@gmail.com';
      
      // Set admin role if it's the admin email
      if (isAdminEmail) {
        console.log('🔑 Admin login detected for:', email);
        data.user.role = 'admin';
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('skilltwin_token', data.token);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithToken = async (authToken: string) => {
    setIsLoading(true);
    try {
      localStorage.setItem('skilltwin_token', authToken);
      await verifyTokenAndLoadUser(authToken);
    } catch (error) {
      console.error('Token login error:', error);
      localStorage.removeItem('skilltwin_token');
      setToken(null);
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (name: string, email: string, password: string, role: 'student' | 'recruiter') => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Check if this is the admin email
      const isAdminEmail = email.toLowerCase() === 'sivadharshana1312@gmail.com';
      
      // Set admin role if it's the admin email
      if (isAdminEmail) {
        console.log('🔑 Admin role assigned during signup for:', email);
        data.user.role = 'admin';
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('skilltwin_token', data.token);
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('skilltwin_token');
  };

  const verifyToken = async (): Promise<boolean> => {
    if (!token) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Check if this is the admin email
        const isAdminEmail = data.user?.email?.toLowerCase() === 'sivadharshana1312@gmail.com';
        
        // Set admin role if it's the admin email
        if (isAdminEmail) {
          console.log('🔑 Admin role assigned via verifyToken for:', data.user.email);
          data.user.role = 'admin';
        }
        
        setUser(data.user);
        return true;
      } else {
        logout();
        return false;
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      logout();
      return false;
    }
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (user) {
      setUser({ ...user, ...updates });
    }
  };

  const refreshUser = async () => {
    if (token) {
      await verifyTokenAndLoadUser(token);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user && !!token,
      isLoading,
      token,
      login,
      loginWithToken,
      signup,
      logout,
      verifyToken,
      updateProfile,
      refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
