import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { 
  userApi, 
  skillsApi, 
  simulationsApi,
  roadmapApi,
  aiContextApi,
  aiApi,
  User, 
  Skill, 
  Simulation,
  Roadmap,
  Activity,
  PracticeResult 
} from "@/lib/api";

// Re-export types with local naming
export interface SkillData {
  _id: string;
  id?: string; // For backwards compatibility
  name: string;
  category?: string;
  mastery: number;
  stability: number;
  confidence: number;
  retention: number;
  status: "strong" | "developing" | "weak";
  lastPracticed?: string;
  practiceCount?: number;
  practiceHistory?: Array<{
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

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  initials: string;
  avatar?: string;
  targetRole: string;
  onboarding: {
    completed: boolean;
    targetRole: string;
    hoursPerDay: number;
    targetWeeks: number;
    experienceLevel: string;
  };
}

export interface AIMessage {
  id: string;
  text: string;
  type: "greeting" | "insight" | "encouragement" | "warning" | "celebration";
  timestamp: Date;
}

interface SkillTwinState {
  // Core data
  skills: SkillData[];
  user: UserProfile | null;
  roadmap: Roadmap | null;
  latestSimulation: Simulation | null;
  activities: Activity[];
  
  // Metrics
  readinessScore: number;
  riskLevel: "low" | "medium" | "high";
  totalLearningHours: number;
  
  // Robot state
  currentMessage: AIMessage | null;
  isRobotSpeaking: boolean;
  robotMood: "happy" | "thinking" | "concerned" | "excited" | "neutral";
  
  // UI state
  isLoading: boolean;
  isConnected: boolean;
  error: string | null;
  lastActivity: string;
}

interface SkillTwinContextType extends SkillTwinState {
  // Skill actions
  practiceSkill: (skillId: string, performance?: 'excellent' | 'good' | 'average' | 'poor') => Promise<PracticeResult | null>;
  updateSkill: (skillId: string, updates: Partial<SkillData>) => void;
  refreshSkills: () => Promise<void>;
  
  // Robot actions
  setRobotMessage: (message: string, type: AIMessage["type"]) => void;
  setRobotSpeaking: (speaking: boolean) => void;
  setRobotMood: (mood: SkillTwinState["robotMood"]) => void;
  
  // Simulation actions
  runSimulation: () => Promise<Simulation | null>;
  
  // Roadmap actions
  completeTask: (weekNumber: number, taskId: string) => Promise<void>;
  refreshRoadmap: () => Promise<void>;
  
  // Helper functions
  calculateReadiness: () => number;
  getSkillById: (skillId: string) => SkillData | undefined;
  getWeakestSkill: () => SkillData | undefined;
  getStrongestSkill: () => SkillData | undefined;
  
  // Data refresh
  refreshAll: () => Promise<void>;
}

const calculateStatus = (mastery: number, stability: number, confidence: number): SkillData["status"] => {
  const avg = (mastery + stability + confidence) / 3;
  if (avg >= 70) return "strong";
  if (avg >= 50) return "developing";
  return "weak";
};

const SkillTwinContext = createContext<SkillTwinContextType | undefined>(undefined);

export const SkillTwinProvider = ({ children }: { children: ReactNode }) => {
  // Core state
  const [skills, setSkills] = useState<SkillData[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [latestSimulation, setLatestSimulation] = useState<Simulation | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  
  // Metrics
  const [readinessScore, setReadinessScore] = useState(0);
  const [riskLevel, setRiskLevel] = useState<"low" | "medium" | "high">("low");
  const [totalLearningHours, setTotalLearningHours] = useState(0);
  
  // Robot state
  const [currentMessage, setCurrentMessage] = useState<AIMessage | null>(null);
  const [isRobotSpeaking, setIsRobotSpeaking] = useState(false);
  const [robotMood, setRobotMood] = useState<SkillTwinState["robotMood"]>("neutral");
  
  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastActivity, setLastActivity] = useState("Completed React Hooks assessment");

  const { isAuthenticated } = useAuth();

  // Dynamically recalculate readiness score when skills change
  useEffect(() => {
    if (skills.length > 0 && !isLoading) {
      const totalScore = skills.reduce((sum, skill) => {
        return sum + (skill.mastery * 0.4 + skill.stability * 0.3 + skill.confidence * 0.2 + skill.retention * 0.1);
      }, 0);
      
      const newReadiness = Math.round(totalScore / skills.length);
      
      // Only update if changed to avoid infinite loops
      if (newReadiness !== readinessScore) {
        setReadinessScore(newReadiness);
        
        // Update risk level based on readiness
        let newRiskLevel: "low" | "medium" | "high" = "high";
        if (newReadiness >= 70) newRiskLevel = "low";
        else if (newReadiness >= 50) newRiskLevel = "medium";
        
        if (newRiskLevel !== riskLevel) {
          setRiskLevel(newRiskLevel);
        }
      }
    }
  }, [skills, isLoading]); // Recalculates when skills or loading state changes

  // Initialize data from API
  useEffect(() => {
    if (isAuthenticated) {
      initializeData();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const initializeData = async () => {
    setIsLoading(true);
    try {
      // Try to get user profile
      const userData = await userApi.getProfile();
      setUser({
        _id: userData._id,
        name: userData.name,
        email: userData.email,
        initials: userData.avatar || userData.name.split(' ').map(n => n[0]).join(''),
        avatar: userData.avatar,
        targetRole: userData.onboarding?.targetRole || 'Frontend Developer Intern',
        onboarding: {
          completed: userData.onboarding?.completed || false,
          targetRole: userData.onboarding?.targetRole || 'Frontend Developer Intern',
          hoursPerDay: userData.onboarding?.hoursPerDay || 2,
          targetWeeks: 12, // Default 12 weeks, can be calculated from targetTimeline if needed
          experienceLevel: userData.onboarding?.experienceLevel || 'beginner'
        }
      });
      
      // Get skills
      const skillsData = await skillsApi.getAll(userData._id);
      if (skillsData.length > 0) {
        setSkills(skillsData as unknown as SkillData[]);
      }
      
      // Get activities
      const activitiesData = await userApi.getActivities(userData._id);
      setActivities(activitiesData);
      if (activitiesData.length > 0) {
        setLastActivity(activitiesData[0].action);
      }
      
      // Update readiness from user data
      setReadinessScore(userData.readinessScore || 0);
      setRiskLevel(userData.riskLevel || 'low');
      setTotalLearningHours(userData.totalLearningHours || 0);
      
      // Get roadmap
      try {
        const roadmapData = await roadmapApi.get(userData._id);
        setRoadmap(roadmapData);
      } catch (e) {
        console.log('No roadmap yet');
      }
      
      // Get latest simulation
      try {
        const simData = await simulationsApi.getLatest(userData._id);
        setLatestSimulation(simData);
      } catch (e) {
        console.log('No simulation yet');
      }
      
      setIsConnected(true);
      setError(null);
      
      // Welcome message
      setRobotMessageInternal(
        `Welcome back, ${userData.name.split(' ')[0]}! Your Skill Twin profile is loading. ${skillsData.length === 0 ? "Let's start adding some skills!" : 'Ready to continue learning?'}`,
        "greeting"
      );
      
    } catch (err) {
      console.error('Failed to connect to API:', err);
      setIsConnected(false);
      setError('Unable to load profile data. Please check your connection.');
      
      setRobotMessageInternal(
        "I'm having trouble connecting to the server. Please make sure you're logged in and try refreshing the page.",
        "insight"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const refreshAll = useCallback(async () => {
    await initializeData();
  }, []);

  // Helper to set robot message (defined early to avoid dependency issues)
  const sendRobotMessage = useCallback((text: string, type: AIMessage["type"]) => {
    const newMessage: AIMessage = {
      id: Date.now().toString(),
      text,
      type,
      timestamp: new Date(),
    };
    setCurrentMessage(newMessage);
    setIsRobotSpeaking(true);
    
    // Auto-stop speaking after message duration
    const duration = Math.max(3000, text.length * 50);
    setTimeout(() => setIsRobotSpeaking(false), duration);
  }, []);

  const refreshSkills = useCallback(async () => {
    if (!user?._id) return;
    
    try {
      setIsLoading(true);
      sendRobotMessage("🔄 Synchronizing AI context from database and regenerating insights with fresh data...", "insight");
      setRobotMood("thinking");
      
      // Step 1: Fetch latest skills data from database
      const skillsData = await skillsApi.getAll(user._id);
      setSkills(skillsData as unknown as SkillData[]);
      
      // Step 2: Recalculate readiness scores
      const result = await userApi.recalculateReadiness(user._id);
      setReadinessScore(result.readinessScore);
      setRiskLevel(result.riskLevel as "low" | "medium" | "high");
      
      // Step 3: Force full AI context sync from all database collections
      try {
        const syncResponse = await aiContextApi.sync();
        console.log('✅ AI context synced:', syncResponse.sections);
      } catch (syncErr) {
        console.warn('AI context sync failed, continuing...', syncErr);
      }
      
      // Step 4: Regenerate AI insights using fresh context
      try {
        const insightsResponse = await aiApi.getInsights(user._id);
        if (insightsResponse.insights?.length > 0) {
          const latestInsight = insightsResponse.insights[0];
          sendRobotMessage(latestInsight, "insight");
          setRobotMood("happy");
          console.log('✅ AI insights regenerated with fresh data');
        }
      } catch (insightErr) {
        console.warn('AI insights generation skipped:', insightErr);
        sendRobotMessage(
          `✨ Data refreshed! Your readiness is ${result.readinessScore}%. All ${skillsData.length} skills synchronized from database.`,
          "insight"
        );
        setRobotMood("happy");
      }
      
    } catch (err) {
      console.error('Failed to refresh skills:', err);
      sendRobotMessage("❌ Failed to refresh data. Please check your connection and try again.", "insight");
      setRobotMood("confused");
    } finally {
      setIsLoading(false);
    }
  }, [user?._id, sendRobotMessage]);

  const refreshRoadmap = useCallback(async () => {
    if (!user?._id) return;
    
    try {
      const roadmapData = await roadmapApi.get(user._id);
      setRoadmap(roadmapData);
    } catch (err) {
      console.error('Failed to refresh roadmap:', err);
    }
  }, [user?._id]);

  const calculateReadiness = useCallback(() => {
    if (skills.length === 0) return 0;
    const avgMastery = skills.reduce((acc, s) => acc + s.mastery, 0) / skills.length;
    const avgConfidence = skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length;
    const avgStability = skills.reduce((acc, s) => acc + s.stability, 0) / skills.length;
    
    const weightedScore = (avgMastery * 0.4) + (avgConfidence * 0.35) + (avgStability * 0.25);
    return Math.round(weightedScore);
  }, [skills]);

  const updateRiskLevel = useCallback((score: number) => {
    if (score >= 75) setRiskLevel("low");
    else if (score >= 55) setRiskLevel("medium");
    else setRiskLevel("high");
  }, []);

  const setRobotMessageInternal = useCallback((text: string, type: AIMessage["type"]) => {
    sendRobotMessage(text, type);
  }, [sendRobotMessage]);

  const setRobotMessage = useCallback((text: string, type: AIMessage["type"]) => {
    sendRobotMessage(text, type);
  }, [sendRobotMessage]);

  const practiceSkill = useCallback(async (
    skillId: string, 
    performance: 'excellent' | 'good' | 'average' | 'poor' = 'good'
  ): Promise<PracticeResult | null> => {
    const skill = skills.find(s => s._id === skillId);
    if (!skill) return null;

    setRobotMood("thinking");
    setRobotMessage(`Analyzing your ${skill.name} practice session...`, "insight");

    // If connected, use API
    if (isConnected && user?._id) {
      try {
        const result = await skillsApi.practice(user._id, skillId, {
          activityType: 'quiz',
          duration: 30,
          performance
        });
        
        // Update local state with new skill data
        setSkills(prevSkills => 
          prevSkills.map(s => s._id === skillId ? result.skill as unknown as SkillData : s)
        );
        
        // Update UI
        setLastActivity(`Practiced ${skill.name}`);
        setTotalLearningHours(prev => prev + 0.5);
        
        // Recalculate readiness
        const readinessResult = await userApi.recalculateReadiness(user._id);
        setReadinessScore(readinessResult.readinessScore);
        setRiskLevel(readinessResult.riskLevel as "low" | "medium" | "high");
        
        // Show AI feedback
        setRobotMessage(result.aiFeedback.observation + " " + result.aiFeedback.advice, 
          result.skill.status === "weak" ? "encouragement" : "celebration");
        setRobotMood(result.skill.status === "weak" ? "concerned" : "excited");
        
        // Refresh activities
        const activitiesData = await userApi.getActivities(user._id);
        setActivities(activitiesData);
        
        return result;
      } catch (err) {
        console.error('API practice failed, falling back to local:', err);
      }
    }
    
    // Fallback: Local simulation
    setSkills(prevSkills => {
      const newSkills = prevSkills.map(s => {
        if (s._id !== skillId) return s;
        
        const multiplier = performance === 'excellent' ? 1.5 : performance === 'good' ? 1 : performance === 'average' ? 0.5 : 0.2;
        const masteryGain = (Math.random() * 4 + 1) * multiplier;
        const stabilityGain = (Math.random() * 3 + 0.5) * multiplier;
        const confidenceGain = (Math.random() * 5 + 2) * multiplier;
        const retentionGain = (Math.random() * 2 + 0.5) * multiplier;
        
        const newMastery = Math.min(100, s.mastery + masteryGain);
        const newStability = Math.min(100, s.stability + stabilityGain);
        const newConfidence = Math.min(100, s.confidence + confidenceGain);
        const newRetention = Math.min(100, s.retention + retentionGain);
        
        return {
          ...s,
          mastery: Math.round(newMastery * 10) / 10,
          stability: Math.round(newStability * 10) / 10,
          confidence: Math.round(newConfidence * 10) / 10,
          retention: Math.round(newRetention * 10) / 10,
          status: calculateStatus(newMastery, newStability, newConfidence),
          lastPracticed: new Date().toISOString(),
        };
      });
      return newSkills;
    });
    
    setTotalLearningHours(prev => prev + 0.5);
    setLastActivity(`Practiced ${skill.name}`);
    
    const messages = {
      weak: `Great effort on ${skill.name}! Every practice session builds your foundation. Keep pushing!`,
      developing: `Nice work on ${skill.name}! Your confidence is growing. I can see the improvement!`,
      strong: `${skill.name} mastery reinforced! Keeping strong skills sharp is smart strategy.`,
    };
    
    setRobotMessage(messages[skill.status], skill.status === "weak" ? "encouragement" : "celebration");
    setRobotMood(skill.status === "weak" ? "concerned" : "excited");
    
    // Readiness will recalculate automatically via useEffect when skills update
    
    return null;
  }, [skills, user?._id, isConnected, setRobotMessage]);

  const updateSkill = useCallback((skillId: string, updates: Partial<SkillData>) => {
    setSkills(prevSkills =>
      prevSkills.map(skill =>
        skill._id === skillId
          ? { 
              ...skill, 
              ...updates, 
              status: calculateStatus(
                updates.mastery ?? skill.mastery,
                updates.stability ?? skill.stability,
                updates.confidence ?? skill.confidence
              )
            }
          : skill
      )
    );
  }, []);

  const runSimulation = useCallback(async (): Promise<Simulation | null> => {
    if (!user?._id) return null;
    
    setRobotMood("thinking");
    setRobotMessage("Running internship readiness simulation...", "insight");
    
    if (isConnected) {
      try {
        const result = await simulationsApi.run(user._id, {
          type: 'internship',
          targetRole: user.targetRole
        });
        
        setLatestSimulation(result);
        
        // Update activities
        const activitiesData = await userApi.getActivities(user._id);
        setActivities(activitiesData);
        
        setRobotMessage(result.aiInsight.observation + " " + result.aiInsight.advice,
          result.successProbability >= 70 ? "celebration" : "insight");
        setRobotMood(result.successProbability >= 70 ? "excited" : "concerned");
        
        return result;
      } catch (err) {
        console.error('Simulation failed:', err);
        setRobotMessage("Simulation couldn't connect to the server. Please try again.", "warning");
        return null;
      }
    }
    
    setRobotMessage("Please connect to the server to run simulations.", "warning");
    return null;
  }, [user, isConnected, setRobotMessage]);

  const completeTask = useCallback(async (weekNumber: number, taskId: string) => {
    if (!user?._id || !roadmap) return;
    
    if (isConnected) {
      try {
        const result = await roadmapApi.completeTask(user._id, weekNumber, taskId);
        setRoadmap(result.roadmap);
        
        // Update activities
        const activitiesData = await userApi.getActivities(user._id);
        setActivities(activitiesData);
        setLastActivity(result.completedTask.title);
        
        setRobotMessage(`Task completed! Week ${weekNumber} progress is now ${result.roadmap.weeks.find(w => w.number === weekNumber)?.progress}%`, "celebration");
        setRobotMood("excited");
      } catch (err) {
        console.error('Failed to complete task:', err);
      }
    } else {
      // Local update
      setRoadmap(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          weeks: prev.weeks.map(week => {
            if (week.number !== weekNumber) return week;
            return {
              ...week,
              tasks: week.tasks.map(task => 
                task._id === taskId ? { ...task, completed: true, completedAt: new Date().toISOString() } : task
              ),
              progress: Math.round(
                (week.tasks.filter(t => t._id === taskId || t.completed).length / week.tasks.length) * 100
              )
            };
          })
        };
      });
    }
  }, [user?._id, roadmap, isConnected, setRobotMessage]);

  const getSkillById = useCallback((skillId: string) => {
    return skills.find(s => s._id === skillId || s.id === skillId);
  }, [skills]);

  const getWeakestSkill = useCallback(() => {
    if (skills.length === 0) return undefined;
    return skills.reduce((weakest, skill) => {
      const weakestAvg = (weakest.mastery + weakest.confidence + weakest.stability) / 3;
      const skillAvg = (skill.mastery + skill.confidence + skill.stability) / 3;
      return skillAvg < weakestAvg ? skill : weakest;
    });
  }, [skills]);

  const getStrongestSkill = useCallback(() => {
    if (skills.length === 0) return undefined;
    return skills.reduce((strongest, skill) => {
      const strongestAvg = (strongest.mastery + strongest.confidence + strongest.stability) / 3;
      const skillAvg = (skill.mastery + skill.confidence + skill.stability) / 3;
      return skillAvg > strongestAvg ? skill : strongest;
    });
  }, [skills]);

  const value: SkillTwinContextType = {
    // State
    skills,
    user,
    roadmap,
    latestSimulation,
    activities,
    readinessScore,
    riskLevel,
    totalLearningHours,
    currentMessage,
    isRobotSpeaking,
    robotMood,
    isLoading,
    isConnected,
    error,
    lastActivity,
    
    // Actions
    practiceSkill,
    updateSkill,
    refreshSkills,
    setRobotMessage,
    setRobotSpeaking: (speaking: boolean) => setIsRobotSpeaking(speaking),
    setRobotMood: (mood: SkillTwinState["robotMood"]) => setRobotMood(mood),
    runSimulation,
    completeTask,
    refreshRoadmap,
    calculateReadiness,
    getSkillById,
    getWeakestSkill,
    getStrongestSkill,
    refreshAll,
  };

  return (
    <SkillTwinContext.Provider value={value}>
      {children}
    </SkillTwinContext.Provider>
  );
};

export const useSkillTwin = () => {
  const context = useContext(SkillTwinContext);
  if (context === undefined) {
    throw new Error("useSkillTwin must be used within a SkillTwinProvider");
  }
  return context;
};
