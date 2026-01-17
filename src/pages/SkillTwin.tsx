import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { AIInsight } from "@/components/shared/AIInsight";
import { SkillTwinRobot } from "@/components/shared/SkillTwinRobot";
import { SkillRadarChart } from "@/components/shared/SkillRadarChart";
import { VoiceChatControls, useSpeech } from "@/components/shared/VoiceChatControls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSkillTwin, SkillData } from "@/context/SkillTwinContext";
import { aiApi } from "@/lib/api";

// Cognitive Twin Components
import RobotAvatar3D from "@/components/cognitive/RobotAvatar3D";
import CognitiveStatusCard from "@/components/cognitive/CognitiveStatusCard";
import InsightFeed from "@/components/cognitive/InsightFeed";
import ActionZone from "@/components/cognitive/ActionZone";

import { 
  Brain, 
  TrendingUp, 
  Shield, 
  Clock, 
  Sparkles, 
  Play, 
  Loader2,
  Trophy,
  Target,
  Zap,
  ChevronRight,
  RefreshCw,
  Wifi,
  WifiOff,
  AlertTriangle,
  X,
  Calendar,
  BarChart3,
  Lightbulb,
  History,
  Flame,
  Filter,
  ArrowUpDown,
  Radar
} from "lucide-react";
import { cn } from "@/lib/utils";

// Helper to calculate days since last practice
const getDaysSinceLastPractice = (lastPracticed?: string): number | null => {
  if (!lastPracticed) return null;
  const lastDate = new Date(lastPracticed);
  const now = new Date();
  const diffTime = now.getTime() - lastDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Format last practiced text
const formatLastPracticed = (lastPracticed?: string): string => {
  const days = getDaysSinceLastPractice(lastPracticed);
  if (days === null) return "Never practiced";
  if (days === 0) return "Practiced today";
  if (days === 1) return "Last practiced: yesterday";
  return `Last practiced: ${days} days ago`;
};

// Check if skill is at decay risk (>5 days)
const isDecayRisk = (lastPracticed?: string): boolean => {
  const days = getDaysSinceLastPractice(lastPracticed);
  return days !== null && days > 5;
};

// Get decay info for a skill
const getDecayInfo = (skillId: string, decayingSkills: any[]) => {
  return decayingSkills.find(s => s._id === skillId)?.decay;
};

// Get decay severity color
const getDecayColor = (severity: string) => {
  if (severity === 'high') return 'text-red-500';
  if (severity === 'medium') return 'text-yellow-500';
  return 'text-muted-foreground';
};

const getProgressVariant = (value: number): "ready" | "caution" | "warning" => {
  if (value >= 70) return "ready";
  if (value >= 50) return "caution";
  return "warning";
};

const SkillTwin = () => {
  const navigate = useNavigate();
  const { 
    skills, 
    setRobotMessage, 
    setRobotMood,
    readinessScore,
    totalLearningHours,
    isConnected,
    isLoading,
    refreshSkills
  } = useSkillTwin();
  
  const [recentlyPracticed, setRecentlyPracticed] = useState<Set<string>>(new Set());
  const [selectedSkill, setSelectedSkill] = useState<SkillData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("status");
  const [showRadarChart, setShowRadarChart] = useState(false);
  const [practiceStreak, setPracticeStreak] = useState(0);
  const [showCognitiveTwin, setShowCognitiveTwin] = useState(true); // Toggle for cognitive features
  const [showAllActiveSkills, setShowAllActiveSkills] = useState(false); // Toggle to show all active skills
  const [decayingSkills, setDecayingSkills] = useState<any[]>([]);
  const [decaySummary, setDecaySummary] = useState<any>(null);
  
  const { speak } = useSpeech();

  // Fetch decaying skills (Phase 2.2) - refreshes when skills change
  useEffect(() => {
    const fetchDecayingSkills = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) return;
      
      try {
        const response = await fetch(`http://localhost:5000/api/skills/${userId}/decaying`);
        if (response.ok) {
          const data = await response.json();
          setDecayingSkills(data.skills || []);
          setDecaySummary(data.summary || null);
        }
      } catch (error) {
        console.error('Error fetching decaying skills:', error);
      }
    };
    
    if (skills.length > 0) {
      fetchDecayingSkills();
    }
  }, [skills]); // Dynamically updates when skills array changes

  // Calculate practice streak dynamically when skills change
  useEffect(() => {
    const calculateStreak = () => {
      const sortedDates = skills
        .filter(s => s.lastPracticed)
        .map(s => new Date(s.lastPracticed!))
        .sort((a, b) => b.getTime() - a.getTime());
      
      if (sortedDates.length === 0) return 0;
      
      let streak = 0;
      let currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);
      
      for (const date of sortedDates) {
        const practiceDate = new Date(date);
        practiceDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((currentDate.getTime() - practiceDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === streak) {
          streak++;
        } else if (diffDays > streak) {
          break;
        }
      }
      
      return streak;
    };
    
    setPracticeStreak(calculateStreak());
  }, [skills]); // Recalculates when skills change

  // Cognitive stats (calculated from skills data)
  const cognitiveStats = useMemo(() => {
    const avgMastery = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.mastery, 0) / skills.length) : 0;
    const avgConfidence = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length) : 0;
    const recentPracticeCount = skills.filter(s => {
      const days = getDaysSinceLastPractice(s.lastPracticed);
      return days !== null && days <= 3;
    }).length;
    const consistencyScore = Math.min(100, (recentPracticeCount / Math.max(1, skills.length)) * 100);
    
    return [
      {
        title: 'Thinking Clarity',
        score: avgMastery,
        insight: avgMastery >= 70 ? 'Your thought organization is strong.' : avgMastery > 0 ? 'Focus on problem decomposition.' : 'Start practicing to build clarity.',
        trend: avgMastery >= 70 ? 'improving' as const : avgMastery >= 40 ? 'stable' as const : 'declining' as const,
        icon: 'brain' as const,
      },
      {
        title: 'Problem Solving',
        score: Math.round((avgMastery + avgConfidence) / 2),
        insight: Math.round((avgMastery + avgConfidence) / 2) >= 70 ? 'Strong pattern matching. Keep practicing edge cases.' : Math.round((avgMastery + avgConfidence) / 2) > 0 ? 'Practice more to improve.' : 'Begin with fundamentals.',
        trend: Math.round((avgMastery + avgConfidence) / 2) >= 70 ? 'improving' as const : Math.round((avgMastery + avgConfidence) / 2) >= 40 ? 'stable' as const : 'declining' as const,
        icon: 'target' as const,
      },
      {
        title: 'Pressure Handling',
        score: avgConfidence,
        insight: avgConfidence >= 70 ? 'Performing well under constraints.' : avgConfidence > 0 ? 'Practice timed challenges.' : 'Start with untimed practice first.',
        trend: avgConfidence >= 70 ? 'improving' as const : avgConfidence >= 40 ? 'stable' as const : 'declining' as const,
        icon: 'gauge' as const,
      },
      {
        title: 'Practice Consistency',
        score: Math.round(consistencyScore),
        insight: practiceStreak > 0 ? `${practiceStreak}-day streak! Consistency is your strength.` : 'Build a practice routine.',
        trend: practiceStreak >= 3 ? 'improving' as const : practiceStreak > 0 ? 'stable' as const : 'declining' as const,
        icon: 'calendar' as const,
      },
      {
        title: 'Learning Velocity',
        score: Math.round((avgMastery * 0.6 + consistencyScore * 0.4)),
        insight: Math.round((avgMastery * 0.6 + consistencyScore * 0.4)) >= 60 ? 'Absorbing concepts steadily. Keep the momentum.' : Math.round((avgMastery * 0.6 + consistencyScore * 0.4)) > 0 ? 'Practice more frequently to accelerate.' : 'Start your learning journey today.',
        trend: Math.round((avgMastery * 0.6 + consistencyScore * 0.4)) >= 60 ? 'improving' as const : Math.round((avgMastery * 0.6 + consistencyScore * 0.4)) >= 30 ? 'stable' as const : 'declining' as const,
        icon: 'zap' as const,
      },
    ];
  }, [skills, practiceStreak]);

  const openSkillDetails = (skill: SkillData) => {
    setSelectedSkill(skill);
    setIsModalOpen(true);
  };

  // Handle voice chat message
  const handleChatMessage = async (message: string) => {
    try {
      setRobotMood("thinking");
      setRobotMessage("Let me think about that...", "insight");
      
      const response = await aiApi.chat({
        message,
        skills,
        readinessScore,
        context: `User has ${skills.length} skills tracked`
      });
      
      if (response.success && response.response) {
        setRobotMood("happy");
        setRobotMessage(response.response, "insight");
        speak(response.response);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setRobotMood("concerned");
      setRobotMessage("Sorry, I couldn't process that. Please try again.", "warning");
    }
  };

  const handlePractice = (skillName: string) => {
    setRobotMood("excited");
    setRobotMessage(`Let's practice ${skillName}! I'll track your progress and update your skill metrics.`, "insight");
    
    // Navigate to practice page with skill pre-selected
    navigate(`/practice?skill=${encodeURIComponent(skillName)}&mode=coding&duration=30`);
  };

  const strongSkills = skills.filter(s => s.status === "strong");
  const developingSkills = skills.filter(s => s.status === "developing");
  const weakSkills = skills.filter(s => s.status === "weak");
  
  const avgConfidence = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length) : 0;
  const avgRetention = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.retention, 0) / skills.length) : 0;

  // Separate active skills from not-started skills
  const { activeSkills, notStartedSkills } = useMemo(() => {
    // Active: has been practiced OR has mastery > 0
    const active = skills.filter(s => s.lastPracticed || s.mastery > 0);
    // Not started: never practiced AND mastery is 0
    const notStarted = skills.filter(s => !s.lastPracticed && s.mastery === 0);
    
    return { activeSkills: active, notStartedSkills: notStarted };
  }, [skills]);

  // Filtered and sorted skills (only apply to active skills)
  const displayedSkills = useMemo(() => {
    let filtered = activeSkills;
    
    // Apply status filter
    if (filterStatus !== "all") {
      filtered = filtered.filter(s => s.status === filterStatus);
    }
    
    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "mastery":
          return b.mastery - a.mastery;
        case "lastPracticed":
          const aDate = a.lastPracticed ? new Date(a.lastPracticed).getTime() : 0;
          const bDate = b.lastPracticed ? new Date(b.lastPracticed).getTime() : 0;
          return bDate - aDate;
        case "decayRisk":
          const aDays = getDaysSinceLastPractice(a.lastPracticed) || 999;
          const bDays = getDaysSinceLastPractice(b.lastPracticed) || 999;
          return bDays - aDays;
        case "name":
          return a.name.localeCompare(b.name);
        case "status":
        default:
          const statusOrder = { weak: 0, developing: 1, strong: 2 };
          return statusOrder[a.status] - statusOrder[b.status];
      }
    });
    
    // Limit to 6 skills by default (prioritize weak/developing)
    if (!showAllActiveSkills) {
      // First get weak/developing skills
      const priority = sorted.filter(s => s.status === 'weak' || s.status === 'developing');
      // Then add strong skills if space available
      const remaining = sorted.filter(s => s.status === 'strong');
      return [...priority, ...remaining].slice(0, 6);
    }
    
    return sorted;
  }, [activeSkills, filterStatus, sortBy, showAllActiveSkills]);

  // Generate dynamic AI insight based on current state
  const weakestSkill = skills.length > 0 ? skills.reduce((weakest, skill) => {
    const weakestAvg = (weakest.mastery + weakest.confidence) / 2;
    const skillAvg = (skill.mastery + skill.confidence) / 2;
    return skillAvg < weakestAvg ? skill : weakest;
  }) : null;

  const strongestSkill = skills.length > 0 ? skills.reduce((strongest, skill) => {
    const strongestAvg = (strongest.mastery + strongest.confidence) / 2;
    const skillAvg = (skill.mastery + skill.confidence) / 2;
    return skillAvg > strongestAvg ? skill : strongest;
  }) : null;

  // Loading state
  if (isLoading && skills.length === 0) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your Skill Twin...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                <Brain className="w-6 h-6 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl font-bold text-foreground">Your Skill Twin</h1>
                  {practiceStreak > 0 && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30 animate-fade-in">
                      <Flame className="w-4 h-4 text-orange-500" />
                      <span className="text-sm font-bold text-orange-500">{practiceStreak}</span>
                      <span className="text-xs text-orange-500/80">day streak</span>
                    </div>
                  )}
                </div>
                <p className="text-muted-foreground">
                  A living digital replica of your skills — practice to watch it evolve.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Cognitive Twin Toggle */}
              <Button 
                variant={showCognitiveTwin ? "default" : "outline"}
                size="sm"
                onClick={() => setShowCognitiveTwin(!showCognitiveTwin)}
                title="Toggle Cognitive Twin View"
                className="gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">Cognitive Twin</span>
              </Button>
              {/* Connection Status */}
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm",
                isConnected 
                  ? "bg-ready/15 text-ready" 
                  : "bg-muted text-muted-foreground"
              )}>
                {isConnected ? (
                  <>
                    <Wifi className="w-4 h-4" />
                    <span>Connected</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4" />
                    <span>Offline</span>
                  </>
                )}
              </div>
              {/* Radar Chart Toggle */}
              <Button 
                variant={showRadarChart ? "default" : "outline"}
                size="icon"
                onClick={() => setShowRadarChart(!showRadarChart)}
                title="Toggle Skill Comparison Chart"
              >
                <Radar className="w-4 h-4" />
              </Button>
              {/* Refresh Button */}
              <Button 
                variant="outline" 
                size="icon"
                onClick={refreshSkills}
                disabled={isLoading}
              >
                <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
              </Button>
            </div>
          </div>
        </div>

        {/* Cognitive Twin Features */}
        {showCognitiveTwin && (
          <>
            {/* 3D Robot Avatar with Voice Chat */}
            <div className="space-y-4 animate-fade-in">
              <RobotAvatar3D />
              <div className="text-center -mt-4">
                <p className="text-sm text-muted-foreground">
                  <span className="text-primary">●</span> Online and analyzing...
                </p>
              </div>
              
              {/* Voice Chat integrated in cognitive section */}
              <div className="card-surface p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-foreground">Chat with Your Cognitive Twin</h4>
                </div>
                <VoiceChatControls onSendMessage={handleChatMessage} />
              </div>
            </div>

            {/* Cognitive Status Cards */}
            <div className="animate-fade-in">
              <div className="flex items-center gap-3 mb-6">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Cognitive Status
                </h2>
                <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {cognitiveStats.map((stat, index) => (
                  <CognitiveStatusCard
                    key={stat.title}
                    {...stat}
                    delay={0.3 + index * 0.1}
                  />
                ))}
              </div>
            </div>

            {/* Insights and Radar Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
              <InsightFeed />
              {skills.length >= 3 && (
                <div className="glass-card-elevated p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <BarChart3 className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-semibold text-foreground">
                        Skill Snapshot
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Your cognitive skill distribution
                      </p>
                    </div>
                  </div>
                  <div className="max-w-md mx-auto">
                    <SkillRadarChart skills={skills} maxSkills={6} />
                  </div>
                </div>
              )}
            </div>

            {/* Action Zone */}
            <ActionZone />
          </>
        )}

        {/* Dimension Legend */}
        <div className="card-surface p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Mastery</p>
                <p className="text-xs text-muted-foreground">Current skill level</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-ready/15 flex items-center justify-center">
                <Shield className="w-4 h-4 text-ready" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Stability</p>
                <p className="text-xs text-muted-foreground">Consistency over time</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-caution/15 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-caution" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Confidence</p>
                <p className="text-xs text-muted-foreground">Under pressure</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center">
                <Clock className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Retention</p>
                <p className="text-xs text-muted-foreground">Long-term memory</p>
              </div>
            </div>
          </div>
        </div>

        {/* Skill Comparison Radar Chart */}
        {showRadarChart && skills.length >= 3 && (
          <div className="card-surface p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Radar className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">Skill Comparison</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRadarChart(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Visual comparison of your top skills. Click on any skill card below for detailed insights.
            </p>
            <div className="max-w-md mx-auto">
              <SkillRadarChart skills={skills} maxSkills={6} />
            </div>
          </div>
        )}

        {/* How It Works */}
        <div className="card-surface p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">How Your Skill Twin Works</p>
              <p className="text-xs text-muted-foreground">Click "Practice Now" to complete real challenges. Your twin updates based on actual performance!</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-ready/10 border border-ready/30">
                <TrendingUp className="w-4 h-4 text-ready" />
                <span className="text-xs font-medium text-ready">Live Updates</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/30">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-xs font-medium text-primary">AI Powered</span>
              </div>
            </div>
          </div>
        </div>

        {/* Show SkillTwinRobot only when cognitive twin is hidden */}
        {!showCognitiveTwin && (
          <div className="space-y-4">
            <SkillTwinRobot />
            <div className="card-surface p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">Chat with Your Twin</h4>
              </div>
              <VoiceChatControls onSendMessage={handleChatMessage} />
            </div>
          </div>
        )}

        {/* Dynamic AI Insight */}
        {strongestSkill && weakestSkill ? (
          <AIInsight
            observation={`Your ${strongestSkill.name} mastery is excellent at ${strongestSkill.mastery}%, but ${weakestSkill.name} confidence is at ${weakestSkill.confidence}%. This gap could impact real-world performance.`}
            impact={`Without balanced skills, your overall readiness stays at ${readinessScore}%. Focus on weak areas to break through.`}
            advice={`Practice ${weakestSkill.name} today to boost your confidence. Just one session can make a difference!`}
          />
        ) : (
          <AIInsight
            observation="Start practicing to help me analyze your skill patterns!"
            impact="I need some activity data to provide personalized insights."
            advice="Click on any skill below to begin your first practice session."
          />
        )}

        {/* Skills at Risk Section (Phase 2.2) */}
        {decayingSkills.length > 0 && (
          <div className="card-surface p-6 border-2 border-warning/30 bg-warning/5 animate-fade-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-warning/20">
                <Flame className="w-5 h-5 text-warning" />
              </div>
              <div className="flex-1">
                <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  Skills at Risk
                  <span className="text-sm font-normal px-2 py-0.5 rounded-full bg-warning/20 text-warning">
                    {decayingSkills.length} skill{decayingSkills.length !== 1 ? 's' : ''}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  These skills haven't been practiced recently and may be losing strength
                </p>
              </div>
            </div>

            {decaySummary && (
              <div className="grid grid-cols-2 gap-4 mb-4 p-3 rounded-lg bg-background/50 border border-border">
                <div>
                  <p className="text-xs text-muted-foreground">High Risk</p>
                  <p className="text-2xl font-bold text-red-500">{decaySummary.highRisk}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Medium Risk</p>
                  <p className="text-2xl font-bold text-yellow-500">{decaySummary.mediumRisk}</p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {decayingSkills.slice(0, 5).map((skill) => (
                <div
                  key={skill._id}
                  onClick={() => openSkillDetails(skill)}
                  className="p-4 rounded-lg bg-background border border-border hover:border-warning/50 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Flame className={cn(
                        "w-4 h-4 animate-pulse",
                        skill.decay.severity === 'high' ? 'text-red-500' : 'text-yellow-500'
                      )} />
                      <h3 className="font-semibold text-foreground">{skill.name}</h3>
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded-full",
                        skill.decay.severity === 'high' ? "bg-red-500/20 text-red-500" : "bg-yellow-500/20 text-yellow-500"
                      )}>
                        {skill.decay.daysSincePractice} days
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <p className="text-sm font-medium text-muted-foreground">Decay</p>
                        <p className="text-lg font-bold text-warning">-{skill.decay.decayPercentage}%</p>
                      </div>
                      <Button size="sm" variant="outline" className="border-primary text-primary hover:bg-primary/10">
                        Practice Now
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>Last practiced: {skill.decay.daysSincePractice} days ago</span>
                    <span className="mx-2">•</span>
                    <span>Mastery: {Math.round(skill.mastery)}%</span>
                  </div>
                </div>
              ))}
            </div>

            {decayingSkills.length > 5 && (
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground">
                  +{decayingSkills.length - 5} more skills at risk
                </p>
              </div>
            )}
          </div>
        )}

        {/* Filtering and Sorting Controls */}
        <div className="card-surface p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <label className="text-sm font-medium text-foreground">Filter by Status</label>
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Skills ({skills.length})</SelectItem>
                  <SelectItem value="strong">Strong ({strongSkills.length})</SelectItem>
                  <SelectItem value="developing">Developing ({developingSkills.length})</SelectItem>
                  <SelectItem value="weak">Needs Work ({weakSkills.length})</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                <label className="text-sm font-medium text-foreground">Sort by</label>
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="status">Status (Weak → Strong)</SelectItem>
                  <SelectItem value="mastery">Mastery (High → Low)</SelectItem>
                  <SelectItem value="lastPracticed">Recently Practiced</SelectItem>
                  <SelectItem value="decayRisk">Decay Risk (High → Low)</SelectItem>
                  <SelectItem value="name">Name (A → Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {filterStatus !== "all" && (
            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <span>Showing {displayedSkills.length} of {activeSkills.length} active skills</span>
              <Button variant="ghost" size="sm" onClick={() => setFilterStatus("all")}>
                Clear filter
              </Button>
            </div>
          )}
        </div>

        {/* Active Skills Grid - Full Cards with All Metrics */}
        {displayedSkills.length > 0 && (
          <>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Active Skills
              </h2>
              <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
              <span className="text-sm text-muted-foreground">
                {showAllActiveSkills ? `${displayedSkills.length} skills` : `Top ${displayedSkills.length} skills`}
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {displayedSkills.map((skill) => (
            <div 
              key={skill._id || skill.id || skill.name} 
              onClick={() => openSkillDetails(skill)}
              className={cn(
                "metric-card transition-all duration-500 cursor-pointer hover:border-primary/50",
                recentlyPracticed.has(skill._id || skill.id || '') && "ring-2 ring-ready ring-offset-2 ring-offset-background"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-foreground">{skill.name}</h3>
                  {recentlyPracticed.has(skill._id || skill.id || '') && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-ready/20 text-ready animate-fade-in">
                      +Improved!
                    </span>
                  )}
                  {(() => {
                    const decay = getDecayInfo(skill._id || skill.id, decayingSkills);
                    if (decay?.isDecaying) {
                      return (
                        <span className={cn(
                          "flex items-center gap-1 text-xs px-2 py-0.5 rounded-full animate-pulse",
                          decay.severity === 'high' ? "bg-red-500/20 text-red-500" : "bg-yellow-500/20 text-yellow-500"
                        )}>
                          <Flame className="w-3 h-3" />
                          {decay.daysSincePractice}d
                        </span>
                      );
                    }
                  })()}
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-sm font-medium capitalize px-2 py-0.5 rounded-full",
                    skill.status === "strong" && "bg-ready/15 text-ready",
                    skill.status === "developing" && "bg-caution/15 text-caution",
                    skill.status === "weak" && "bg-warning/15 text-warning"
                  )}>
                    {skill.status}
                  </span>
                </div>
              </div>
              
              {/* Last Practiced Timestamp */}
              <div className="mb-4">
                <p className={cn(
                  "text-xs",
                  isDecayRisk(skill.lastPracticed) ? "text-warning" : "text-muted-foreground"
                )}>
                  {formatLastPracticed(skill.lastPracticed)}
                  {isDecayRisk(skill.lastPracticed) && (
                    <span className="ml-2 inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Decay risk increasing
                    </span>
                  )}
                </p>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <TrendingUp className="w-3 h-3" /> Mastery
                    </span>
                    <span className={cn(
                      "font-medium transition-all duration-300",
                      recentlyPracticed.has(skill.id) ? "text-ready scale-110" : "text-foreground"
                    )}>
                      {skill.mastery.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar value={skill.mastery} variant={getProgressVariant(skill.mastery)} size="sm" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Shield className="w-3 h-3" /> Stability
                    </span>
                    <span className={cn(
                      "font-medium transition-all duration-300",
                      recentlyPracticed.has(skill.id) ? "text-ready scale-110" : "text-foreground"
                    )}>
                      {skill.stability.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar value={skill.stability} variant={getProgressVariant(skill.stability)} size="sm" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Sparkles className="w-3 h-3" /> Confidence
                    </span>
                    <span className={cn(
                      "font-medium transition-all duration-300",
                      recentlyPracticed.has(skill.id) ? "text-ready scale-110" : "text-foreground"
                    )}>
                      {skill.confidence.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar value={skill.confidence} variant={getProgressVariant(skill.confidence)} size="sm" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Retention
                    </span>
                    <span className={cn(
                      "font-medium transition-all duration-300",
                      recentlyPracticed.has(skill.id) ? "text-ready scale-110" : "text-foreground"
                    )}>
                      {skill.retention.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar value={skill.retention} variant={getProgressVariant(skill.retention)} size="sm" />
                </div>

                {/* Practice button */}
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePractice(skill.name);
                  }}
                  variant={skill.status === "weak" ? "default" : "outline"}
                  className={cn(
                    "w-full mt-2",
                    skill.status === "weak" && "bg-warning hover:bg-warning/90",
                    skill.status === "developing" && "border-caution/50 hover:bg-caution/10"
                  )}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Practice Now
                  <ChevronRight className="w-4 h-4 ml-auto" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        
        {/* Show All / Show Less Toggle */}
        {activeSkills.length > 6 && (
          <div className="flex justify-center mt-4">
            <Button 
              variant="outline" 
              onClick={() => setShowAllActiveSkills(!showAllActiveSkills)}
              className="gap-2"
            >
              {showAllActiveSkills ? (
                <>
                  <ChevronRight className="w-4 h-4 rotate-90" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronRight className="w-4 h-4 -rotate-90" />
                  Show All {activeSkills.length} Skills
                </>
              )}
            </Button>
          </div>
        )}
          </>
        )}

        {/* Not Started Skills - Collapsed Minimal Cards */}
        {notStartedSkills.length > 0 && (
          <>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Skills to Unlock
              </h2>
              <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
              <span className="text-sm text-muted-foreground">{notStartedSkills.length} skills</span>
            </div>
            <div className="card-surface p-4">
              <p className="text-sm text-muted-foreground mb-4">
                These skills are part of your roadmap but haven't been practiced yet. Click to start building your twin!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {notStartedSkills.map((skill) => (
                  <div
                    key={skill._id || skill.id || skill.name}
                    onClick={() => handlePractice(skill.name)}
                    className="group p-4 rounded-lg border border-dashed border-border hover:border-primary/50 hover:bg-primary/5 cursor-pointer transition-all duration-200"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {skill.name}
                      </h4>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Play className="w-3 h-3" />
                      <span>Click to start practicing</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Summary Stats */}
        <div className="card-surface p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-caution" />
            Twin Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div className="text-center p-4 rounded-xl bg-ready/10 border border-ready/20">
              <p className="text-3xl font-bold text-ready">{strongSkills.length}</p>
              <p className="text-sm text-muted-foreground">Strong Skills</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-caution/10 border border-caution/20">
              <p className="text-3xl font-bold text-caution">{developingSkills.length}</p>
              <p className="text-sm text-muted-foreground">Developing</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-warning/10 border border-warning/20">
              <p className="text-3xl font-bold text-warning">{weakSkills.length}</p>
              <p className="text-sm text-muted-foreground">Needs Work</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-primary/10 border border-primary/20">
              <p className="text-3xl font-bold text-primary">{avgConfidence}%</p>
              <p className="text-sm text-muted-foreground">Avg. Confidence</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-muted/50 border border-border">
              <p className="text-3xl font-bold text-foreground">{avgRetention}%</p>
              <p className="text-sm text-muted-foreground">Avg. Retention</p>
            </div>
          </div>
          
          {/* Readiness indicator */}
          <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Target className="w-6 h-6 text-primary" />
                <div>
                  <p className="font-semibold text-foreground">Overall Readiness</p>
                  <p className="text-sm text-muted-foreground">Based on all skill dimensions</p>
                </div>
              </div>
              <div className="text-right">
                <p className={cn(
                  "text-4xl font-bold",
                  readinessScore >= 75 ? "text-ready" : readinessScore >= 55 ? "text-caution" : "text-warning"
                )}>
                  {readinessScore}%
                </p>
                <p className="text-xs text-muted-foreground">
                  {readinessScore >= 75 ? "Ready to apply!" : readinessScore >= 55 ? "Almost there" : "Keep practicing"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Skill Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedSkill && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{selectedSkill.name}</span>
                    <span className={cn(
                      "text-sm font-medium capitalize px-2 py-0.5 rounded-full",
                      selectedSkill.status === "strong" && "bg-ready/15 text-ready",
                      selectedSkill.status === "developing" && "bg-caution/15 text-caution",
                      selectedSkill.status === "weak" && "bg-warning/15 text-warning"
                    )}>
                      {selectedSkill.status}
                    </span>
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* Last Practiced */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Last Practice</span>
                  </div>
                  <span className={cn(
                    "text-sm font-medium",
                    isDecayRisk(selectedSkill.lastPracticed) ? "text-warning" : "text-foreground"
                  )}>
                    {formatLastPracticed(selectedSkill.lastPracticed)}
                    {isDecayRisk(selectedSkill.lastPracticed) && (
                      <AlertTriangle className="w-4 h-4 inline ml-2 text-warning" />
                    )}
                  </span>
                </div>

                {/* Skill Dimensions */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <BarChart3 className="w-4 h-4" />
                    Skill Dimensions
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-muted/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" /> Mastery
                        </span>
                        <span className="text-lg font-bold text-foreground">{selectedSkill.mastery.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={selectedSkill.mastery} variant={getProgressVariant(selectedSkill.mastery)} size="sm" />
                      <p className="text-xs text-muted-foreground">Your current skill level based on practice performance</p>
                    </div>
                    
                    <div className="p-4 rounded-xl bg-muted/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <Shield className="w-4 h-4" /> Stability
                        </span>
                        <span className="text-lg font-bold text-foreground">{selectedSkill.stability.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={selectedSkill.stability} variant={getProgressVariant(selectedSkill.stability)} size="sm" />
                      <p className="text-xs text-muted-foreground">How consistent your performance is over time</p>
                    </div>
                    
                    <div className="p-4 rounded-xl bg-muted/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <Sparkles className="w-4 h-4" /> Confidence
                        </span>
                        <span className="text-lg font-bold text-foreground">{selectedSkill.confidence.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={selectedSkill.confidence} variant={getProgressVariant(selectedSkill.confidence)} size="sm" />
                      <p className="text-xs text-muted-foreground">Performance under pressure or time constraints</p>
                    </div>
                    
                    <div className="p-4 rounded-xl bg-muted/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <Clock className="w-4 h-4" /> Retention
                        </span>
                        <span className="text-lg font-bold text-foreground">{selectedSkill.retention.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={selectedSkill.retention} variant={getProgressVariant(selectedSkill.retention)} size="sm" />
                      <p className="text-xs text-muted-foreground">Long-term memory and knowledge retention</p>
                    </div>
                  </div>
                </div>

                {/* Practice History */}
                {selectedSkill.practiceHistory && selectedSkill.practiceHistory.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <History className="w-4 h-4" />
                      Recent Practice Sessions
                    </h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {selectedSkill.practiceHistory.slice(0, 5).map((session, index) => (
                        <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-muted/20 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {new Date(session.date).toLocaleDateString()}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {session.duration} min
                            </span>
                          </div>
                          <span className="text-ready text-xs">
                            +{((session.scoreImprovement.mastery + session.scoreImprovement.confidence) / 2).toFixed(1)}% avg
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Tips */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-caution" />
                    AI Recommendations
                  </h4>
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
                    {selectedSkill.status === 'weak' && (
                      <>
                        <p className="text-sm text-foreground">• Focus on fundamentals first. Build a strong foundation.</p>
                        <p className="text-sm text-foreground">• Practice daily for at least 20 minutes for faster improvement.</p>
                        <p className="text-sm text-foreground">• Start with easier challenges to build confidence.</p>
                      </>
                    )}
                    {selectedSkill.status === 'developing' && (
                      <>
                        <p className="text-sm text-foreground">• You're making progress! Consistency is key.</p>
                        <p className="text-sm text-foreground">• Try medium difficulty challenges to push your limits.</p>
                        <p className="text-sm text-foreground">• Review mistakes from previous sessions.</p>
                      </>
                    )}
                    {selectedSkill.status === 'strong' && (
                      <>
                        <p className="text-sm text-foreground">• Excellent! Focus on advanced topics and edge cases.</p>
                        <p className="text-sm text-foreground">• Practice under time pressure to maintain confidence.</p>
                        <p className="text-sm text-foreground">• Consider helping others to reinforce your knowledge.</p>
                      </>
                    )}
                    {isDecayRisk(selectedSkill.lastPracticed) && (
                      <p className="text-sm text-warning mt-2">
                        ⚠️ This skill hasn't been practiced recently. A quick review session can prevent decay.
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                <Button 
                  className="w-full" 
                  onClick={() => {
                    setIsModalOpen(false);
                    handlePractice(selectedSkill.name);
                  }}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Practice Session
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default SkillTwin;
