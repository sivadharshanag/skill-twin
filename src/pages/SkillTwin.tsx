import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { AIInsight } from "@/components/shared/AIInsight";
import { SkillTwinRobot } from "@/components/shared/SkillTwinRobot";
import { Button } from "@/components/ui/button";
import { useSkillTwin } from "@/context/SkillTwinContext";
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
  WifiOff
} from "lucide-react";
import { cn } from "@/lib/utils";

const getProgressVariant = (value: number): "ready" | "caution" | "warning" => {
  if (value >= 70) return "ready";
  if (value >= 50) return "caution";
  return "warning";
};

const SkillTwin = () => {
  const { 
    skills, 
    practiceSkill, 
    setRobotMessage, 
    setRobotMood,
    readinessScore,
    totalLearningHours,
    isConnected,
    isLoading,
    refreshSkills
  } = useSkillTwin();
  
  const [practicingSkill, setPracticingSkill] = useState<string | null>(null);
  const [recentlyPracticed, setRecentlyPracticed] = useState<Set<string>>(new Set());
  const [selectedPerformance, setSelectedPerformance] = useState<'excellent' | 'good' | 'average' | 'poor'>('good');

  const handlePractice = async (skillId: string, skillName: string) => {
    setPracticingSkill(skillId);
    setRobotMood("thinking");
    setRobotMessage(`Analyzing your ${skillName} practice session... Let me evaluate your performance patterns.`, "insight");
    
    // Simulate practice session with a loading state
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Update skill with selected performance
    await practiceSkill(skillId, selectedPerformance);
    setPracticingSkill(null);
    
    // Mark as recently practiced for visual feedback
    setRecentlyPracticed(prev => new Set(prev).add(skillId));
    setTimeout(() => {
      setRecentlyPracticed(prev => {
        const newSet = new Set(prev);
        newSet.delete(skillId);
        return newSet;
      });
    }, 5000);
  };

  const strongSkills = skills.filter(s => s.status === "strong");
  const developingSkills = skills.filter(s => s.status === "developing");
  const weakSkills = skills.filter(s => s.status === "weak");
  
  const avgConfidence = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length) : 0;
  const avgRetention = skills.length > 0 ? Math.round(skills.reduce((acc, s) => acc + s.retention, 0) / skills.length) : 0;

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
                <h1 className="text-3xl font-bold text-foreground">Your Skill Twin</h1>
                <p className="text-muted-foreground">
                  A living digital replica of your skills — practice to watch it evolve.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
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

        {/* Practice Performance Selector */}
        <div className="card-surface p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Practice Performance Level</p>
              <p className="text-xs text-muted-foreground">Select how well you performed before practicing a skill</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {(['excellent', 'good', 'average', 'poor'] as const).map((level) => (
                <Button 
                  key={level}
                  variant={selectedPerformance === level ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPerformance(level)}
                  className={cn(
                    "capitalize",
                    selectedPerformance === level && level === 'excellent' && "bg-ready hover:bg-ready/90",
                    selectedPerformance === level && level === 'good' && "bg-primary hover:bg-primary/90",
                    selectedPerformance === level && level === 'average' && "bg-caution hover:bg-caution/90 text-caution-foreground",
                    selectedPerformance === level && level === 'poor' && "bg-warning hover:bg-warning/90"
                  )}
                >
                  {level === 'excellent' && <Trophy className="w-3 h-3 mr-1" />}
                  {level === 'good' && <Target className="w-3 h-3 mr-1" />}
                  {level === 'average' && <Zap className="w-3 h-3 mr-1" />}
                  {level}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Skill Twin Robot */}
        <SkillTwinRobot />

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

        {/* Quick Practice Section */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-caution" />
              <h3 className="text-lg font-semibold text-foreground">Quick Practice</h3>
            </div>
            <span className="text-sm text-muted-foreground">{totalLearningHours} hours learned</span>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Click on a skill below to practice and watch your twin evolve in real-time.
          </p>
          <div className="flex flex-wrap gap-2">
            {weakSkills.concat(developingSkills).slice(0, 4).map(skill => (
              <Button
                key={skill.id}
                variant="outline"
                size="sm"
                onClick={() => handlePractice(skill.id, skill.name)}
                disabled={practicingSkill !== null}
                className={cn(
                  "border-dashed",
                  skill.status === "weak" && "border-warning/50 hover:border-warning hover:bg-warning/10",
                  skill.status === "developing" && "border-caution/50 hover:border-caution hover:bg-caution/10"
                )}
              >
                {practicingSkill === skill.id ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                Practice {skill.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Skills Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {skills.map((skill) => (
            <div 
              key={skill.id} 
              className={cn(
                "metric-card transition-all duration-500",
                recentlyPracticed.has(skill.id) && "ring-2 ring-ready ring-offset-2 ring-offset-background",
                practicingSkill === skill.id && "animate-pulse"
              )}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-foreground">{skill.name}</h3>
                  {recentlyPracticed.has(skill.id) && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-ready/20 text-ready animate-fade-in">
                      +Improved!
                    </span>
                  )}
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
                  onClick={() => handlePractice(skill.id, skill.name)}
                  disabled={practicingSkill !== null}
                  variant={skill.status === "weak" ? "default" : "outline"}
                  className={cn(
                    "w-full mt-2",
                    skill.status === "weak" && "bg-warning hover:bg-warning/90",
                    skill.status === "developing" && "border-caution/50 hover:bg-caution/10"
                  )}
                >
                  {practicingSkill === skill.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Practicing...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Practice Now
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>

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
    </MainLayout>
  );
};

export default SkillTwin;
