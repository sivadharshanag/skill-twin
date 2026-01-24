import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { AIInsight } from "@/components/shared/AIInsight";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { CourseRecommendations } from "@/components/shared/CourseRecommendations";
import { RegulationLockModal } from "@/components/shared/RegulationLockModal";
import { Button } from "@/components/ui/button";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { useAuth } from "@/context/AuthContext";
import { regulationApi } from "@/lib/api";
import { Map, CheckCircle, Circle, Clock, ArrowRight, Loader2, RefreshCw, Sparkles, Plus, Play, Trophy, Star, Calendar, TrendingUp, PartyPopper, GraduationCap, Book, ExternalLink, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  reason: string;
  duration: string;
  type: "mandatory" | "optional";
  completed: boolean;
  skill: string;
}

interface Week {
  number: number;
  focus: string;
  tasks: Task[];
  progress: number;
}

const Roadmap = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { 
    skills, 
    roadmap, 
    completeTask, 
    refreshRoadmap,
    readinessScore,
    getWeakestSkill,
    isLoading,
    isConnected
  } = useSkillTwin();
  
  const [localRoadmap, setLocalRoadmap] = useState<Week[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [celebratingWeek, setCelebratingWeek] = useState<number | null>(null);
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(null);
  
  // Regulation engine state
  const [weekLocks, setWeekLocks] = useState<Record<number, { locked: boolean; reason: string; message: string; robotMessage?: string; requirements?: any }>>({});
  const [lockModal, setLockModal] = useState<{
    isOpen: boolean;
    title: string;
    reason: string;
    message: string;
    robotMessage?: string;
    requirements?: any;
  }>({
    isOpen: false,
    title: '',
    reason: '',
    message: ''
  });

  const weakestSkill = getWeakestSkill();
  
  // Check for onboarding welcome message
  useEffect(() => {
    if (location.state?.fromOnboarding && location.state?.message) {
      setWelcomeMessage(location.state.message);
      // Clear state to avoid showing message on refresh
      window.history.replaceState({}, document.title);
      
      // Auto-hide after 5 seconds
      setTimeout(() => setWelcomeMessage(null), 5000);
    }
  }, [location.state]);
  
  // Get user's first name
  const firstName = user?.name?.split(' ')[0] || 'there';
  const targetRole = user?.onboarding?.targetRole || 'your goal';
  
  // Calculate days since roadmap started (using user creation or roadmap creation)
  const getDaysSinceStart = () => {
    const startDate = roadmap?.createdAt ? new Date(roadmap.createdAt) : new Date();
    const now = new Date();
    const diffTime = now.getTime() - startDate.getTime();
    return Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  };
  
  // Find current week (first incomplete week)
  const getCurrentWeekNumber = () => {
    const incompleteWeek = localRoadmap.find(w => w.progress < 100);
    return incompleteWeek?.number || localRoadmap.length;
  };
  
  // Calculate estimated skill impact for a task
  const getSkillImpact = (skillName: string) => {
    const skill = skills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
    if (!skill) return 3;
    if (skill.mastery < 50) return 5;
    if (skill.mastery < 70) return 3;
    return 2;
  };
  
  // Detect if a task is from a course enrollment
  const isCourseTask = (title: string) => {
    // Course tasks have format: "CourseName - Module Topic"
    return title.includes(' - ') && !title.toLowerCase().includes('build') && !title.toLowerCase().includes('complete') && !title.toLowerCase().includes('practice');
  };

  // Extract course info from task title
  const getCourseInfo = (title: string) => {
    if (!isCourseTask(title)) return null;
    const [courseName, moduleTopic] = title.split(' - ');
    // Convert course name to slug (e.g., "Advanced React" -> "advanced-react")
    const slug = courseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    return { courseName, moduleTopic, slug };
  };

  // Handle starting practice for a skill - navigate to Learn page first
  const handleStartPractice = (skillName: string, taskId?: string, weekNumber?: number) => {
    const params = new URLSearchParams();
    params.set('skill', skillName);
    if (taskId) params.set('taskId', taskId);
    if (weekNumber) params.set('weekNumber', weekNumber.toString());
    navigate(`/learn?${params.toString()}`);
  };

  // Load roadmap from context (backend only)
  useEffect(() => {
    if (roadmap?.weeks) {
      // Use roadmap from API
      const formattedWeeks = roadmap.weeks.map((week: any, weekIdx: number) => ({
        number: week.weekNumber || week.number || weekIdx + 1,
        focus: week.focus,
        progress: week.progress || 0,
        tasks: week.tasks.map((task: any, taskIdx: number) => ({
          id: task._id || task.id || `week-${weekIdx}-task-${taskIdx}`,
          title: task.title,
          reason: task.reason || 'Improve your skills',
          duration: task.duration || '1h',
          type: task.type || 'mandatory',
          completed: task.completed || false,
          skill: task.skillName || task.skill || 'General'
        }))
      }));
      setLocalRoadmap(formattedWeeks);
      
      // Check progression locks for future weeks
      checkWeekLocks(formattedWeeks);
    } else if (!isLoading && isConnected) {
      // If no roadmap exists, trigger backend generation
      console.log('No roadmap found, triggering backend generation...');
      handleRegenerateRoadmap();
    }
  }, [roadmap]);
  
  // Check which weeks are locked by regulation engine
  const checkWeekLocks = async (weeks: Week[]) => {
    const locks: Record<number, any> = {};
    const currentWeek = weeks.find(w => w.progress < 100)?.number || weeks.length;
    
    // Check each week after the current one
    for (const week of weeks) {
      if (week.number > currentWeek) {
        try {
          const progression = await regulationApi.checkRoadmapProgression(week.number);
          if (!progression.allowed) {
            locks[week.number] = {
              locked: true,
              reason: progression.reason,
              message: progression.message,
              robotMessage: progression.robotMessage,
              requirements: progression.requirements
            };
          }
        } catch (error) {
          console.error(`Failed to check week ${week.number} lock:`, error);
          // Fail open - don't lock on error
        }
      }
    }
    
    setWeekLocks(locks);
  };

  const handleCompleteTask = async (weekNumber: number, taskId: string) => {
    setCompletingTask(taskId);
    
    try {
      await completeTask(weekNumber, taskId);
      
      // Update local state
      setLocalRoadmap(prev => prev.map(week => {
        if (week.number === weekNumber) {
          const updatedTasks = week.tasks.map(task => 
            task.id === taskId ? { ...task, completed: true } : task
          );
          const completedCount = updatedTasks.filter(t => t.completed).length;
          const progress = Math.round((completedCount / updatedTasks.length) * 100);
          
          // Trigger celebration if week just completed
          if (progress === 100) {
            setCelebratingWeek(weekNumber);
            setTimeout(() => setCelebratingWeek(null), 3000);
          }
          
          return { ...week, tasks: updatedTasks, progress };
        }
        return week;
      }));
    } catch (error) {
      console.error('Failed to complete task:', error);
    } finally {
      setCompletingTask(null);
    }
  };

  const handleRegenerateRoadmap = async () => {
    setIsGenerating(true);
    try {
      await refreshRoadmap();
      setRobotMessage?.('Roadmap regenerated based on your current skills!', 'celebration');
    } catch (error) {
      console.error('Failed to regenerate roadmap:', error);
      setRobotMessage?.('Failed to regenerate roadmap. Please try again.', 'warning');
    } finally {
      setIsGenerating(false);
    }
  };

  // Calculate summary stats
  const totalWeeks = localRoadmap.length;
  const mandatoryTasks = localRoadmap.flatMap(w => w.tasks).filter(t => t.type === 'mandatory').length;
  const optionalTasks = localRoadmap.flatMap(w => w.tasks).filter(t => t.type === 'optional').length;
  const completedTasks = localRoadmap.flatMap(w => w.tasks).filter(t => t.completed).length;
  const totalHours = localRoadmap.flatMap(w => w.tasks).reduce((acc, t) => {
    const hours = parseFloat(t.duration.replace('h', ''));
    return acc + (isNaN(hours) ? 1 : hours);
  }, 0);
  const overallProgress = localRoadmap.length > 0 
    ? Math.round(localRoadmap.reduce((acc, w) => acc + w.progress, 0) / localRoadmap.length)
    : 0;

  // Generate dynamic AI insight
  const generateInsight = () => {
    if (weakestSkill) {
      const potentialImprovement = Math.min(readinessScore + 15, 95);
      return {
        observation: `Your roadmap prioritizes ${weakestSkill.name} because it has the highest impact on your readiness score at ${weakestSkill.mastery}% mastery.`,
        impact: `Completing this ${totalWeeks}-week plan could increase your readiness from ${readinessScore}% to ~${potentialImprovement}%.`,
        advice: "Focus on mandatory tasks first. Optional tasks help maintain and reinforce strong skills."
      };
    }
    return {
      observation: "Your roadmap is designed to help you reach your learning goals systematically.",
      impact: "Following this plan will improve your overall skill profile.",
      advice: "Complete tasks in order and track your progress regularly."
    };
  };

  const insight = generateInsight();

  if (isLoading && localRoadmap.length === 0) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your roadmap...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Welcome Message from Onboarding */}
        {welcomeMessage && (
          <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-xl p-4 animate-slide-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                  <PartyPopper className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{welcomeMessage}</p>
                  <p className="text-sm text-muted-foreground">Your AI-powered learning journey starts now!</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setWelcomeMessage(null)}
              >
                ✕
              </Button>
            </div>
          </div>
        )}

        {/* Week Completion Celebration */}
        {celebratingWeek && (
          <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div className="bg-gradient-to-br from-ready/20 to-primary/20 backdrop-blur-sm p-8 rounded-2xl border-2 border-ready/50 animate-bounce shadow-2xl">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex gap-2">
                  <PartyPopper className="w-10 h-10 text-ready animate-pulse" />
                  <Trophy className="w-10 h-10 text-yellow-500 animate-pulse" />
                  <Star className="w-10 h-10 text-ready animate-pulse" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">Week {celebratingWeek} Complete! 🎉</h2>
                <p className="text-muted-foreground">Amazing work, {firstName}! Keep the momentum going!</p>
              </div>
            </div>
          </div>
        )}

        {/* Personalized Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
              <Map className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Hey {firstName}, your path to {targetRole}
              </h1>
              <div className="flex items-center gap-4 text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  Day {getDaysSinceStart()} of your journey
                </span>
                <span className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-ready" />
                  Week {getCurrentWeekNumber()} of {localRoadmap.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Overall Progress</h3>
              <p className="text-sm text-muted-foreground">{completedTasks} of {mandatoryTasks + optionalTasks} tasks completed</p>
            </div>
            <span className="text-2xl font-bold text-primary">{overallProgress}%</span>
          </div>
          <ProgressBar value={overallProgress} variant="primary" size="lg" />
        </div>

        {/* AI Insight */}
        <AIInsight
          observation={insight.observation}
          impact={insight.impact}
          advice={insight.advice}
        />

        {/* Timeline */}
        <div className="relative space-y-6">
          {/* Vertical line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

          {localRoadmap.map((week, weekIndex) => {
            const isCurrentWeek = week.number === getCurrentWeekNumber();
            const weekLock = weekLocks[week.number];
            const isLocked = weekLock?.locked || false;
            
            return (
            <div key={week.number} className={cn(
              "relative animate-slide-up",
              isCurrentWeek && "scale-[1.02]",
              isLocked && "opacity-60"
            )} 
            style={{ animationDelay: `${weekIndex * 100}ms` }}
            data-current-week={isCurrentWeek}
            >
              {/* Locked Week Overlay */}
              {isLocked && (
                <div 
                  className="absolute inset-0 z-20 bg-background/60 backdrop-blur-[2px] rounded-lg cursor-pointer flex items-center justify-center group"
                  onClick={() => setLockModal({
                    isOpen: true,
                    title: `Week ${week.number} Locked`,
                    reason: "incomplete_previous",
                    message: `Complete Week ${week.number - 1} to unlock this week`,
                    robotMessage: "Focus on mastering your current week before moving forward. Consistent progress is key! 🎯",
                    requirements: []
                  })}
                >
                  <div className="card-surface p-6 shadow-xl border-2 border-warning/30 transform group-hover:scale-105 transition-transform">
                    <div className="flex items-center gap-3 mb-2">
                      <Lock className="w-6 h-6 text-warning" />
                      <h3 className="text-lg font-bold text-foreground">Week Locked</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">Complete Week {week.number - 1} to continue</p>
                    <Button size="sm" variant="outline">
                      View Details
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              )}
              
              {/* Current Week Badge */}
              {isCurrentWeek && week.progress < 100 && (
                <div className="absolute -top-2 left-16 z-20 px-3 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full animate-pulse shadow-lg">
                  📍 You are here
                </div>
              )}
              {/* Week marker */}
              <div className="flex items-start gap-4">
                <div className={cn(
                  "relative z-10 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold transition-all duration-300",
                  week.progress === 100 ? "bg-ready text-ready-foreground" :
                  isCurrentWeek ? "bg-primary text-primary-foreground ring-4 ring-primary/30" :
                  week.progress > 0 ? "bg-primary/70 text-primary-foreground" : "bg-secondary text-muted-foreground"
                )}>
                  {week.progress === 100 ? <CheckCircle className="w-6 h-6" /> : week.number}
                </div>
                
                <div className="flex-1 space-y-4">
                  {/* Week header */}
                  <div className={cn(
                    "card-surface p-4 transition-all duration-300",
                    isCurrentWeek && week.progress < 100 && "border-primary/50 bg-primary/5"
                  )}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-foreground">
                          Week {week.number}: {week.focus}
                        </h2>
                        {week.progress === 100 && (
                          <Trophy className="w-5 h-5 text-yellow-500" />
                        )}
                      </div>
                      <span className={cn(
                        "text-sm font-medium",
                        week.progress === 100 ? "text-ready" : week.progress > 0 ? "text-primary" : "text-muted-foreground"
                      )}>
                        {week.progress}% complete
                      </span>
                    </div>
                    <ProgressBar 
                      value={week.progress} 
                      variant={week.progress === 100 ? "ready" : week.progress > 0 ? "primary" : "default"} 
                      size="sm" 
                    />
                  </div>

                  {/* Tasks */}
                  <div className="space-y-3 pl-2">
                    {week.tasks.map((task, taskIndex) => {
                      const courseInfo = getCourseInfo(task.title);
                      const isFromCourse = !!courseInfo;
                      
                      return (
                      <div 
                        key={task.id || `${week.number}-${taskIndex}`} 
                        className={cn(
                          "card-surface p-4 transition-all duration-200",
                          task.completed && "opacity-60 bg-ready/5",
                          isFromCourse && !task.completed && "border-l-4 border-l-blue-500 bg-blue-500/5"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => !task.completed && handleCompleteTask(week.number, task.id)}
                            disabled={task.completed || completingTask === task.id}
                            className="mt-0.5"
                          >
                            {completingTask === task.id ? (
                              <Loader2 className="w-5 h-5 text-primary animate-spin" />
                            ) : task.completed ? (
                              <CheckCircle className="w-5 h-5 text-ready" />
                            ) : (
                              <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors cursor-pointer" />
                            )}
                          </button>
                          
                          <div className="flex-1 space-y-2">
                            {/* Course Badge */}
                            {isFromCourse && courseInfo && (
                              <div className="flex items-center gap-2 mb-1">
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-500/15 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                                  <GraduationCap className="w-3 h-3" />
                                  <span>{courseInfo.courseName}</span>
                                </div>
                                <button
                                  onClick={() => navigate(`/courses/${courseInfo.slug}`)}
                                  className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  <Book className="w-3 h-3" />
                                  View Course
                                </button>
                              </div>
                            )}
                            <div className="flex items-start justify-between gap-4">
                              <h3 className={cn(
                                "font-medium",
                                task.completed ? "text-muted-foreground line-through" : "text-foreground"
                              )}>
                                {isFromCourse && courseInfo ? courseInfo.moduleTopic : task.title}
                              </h3>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {/* Skill Impact Preview */}
                                {!task.completed && task.skill !== 'All Skills' && task.skill !== 'Assessment' && task.skill !== 'Varies' && (
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-ready/15 text-ready font-medium">
                                    +{getSkillImpact(task.skill)}% mastery
                                  </span>
                                )}
                                <span className={cn(
                                  "text-xs px-2 py-0.5 rounded-full",
                                  task.type === "mandatory" 
                                    ? "bg-primary/15 text-primary" 
                                    : "bg-secondary text-muted-foreground"
                                )}>
                                  {task.type}
                                </span>
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {task.duration}
                                </span>
                              </div>
                            </div>
                            
                            <p className="text-sm text-muted-foreground flex items-start gap-2">
                              <ArrowRight className="w-3 h-3 mt-1 flex-shrink-0 text-primary" />
                              <span><span className="text-primary">Why:</span> {task.reason}</span>
                            </p>
                            
                            <div className="flex items-center justify-between">
                              <span className="inline-block text-xs bg-secondary px-2 py-0.5 rounded text-muted-foreground">
                                {task.skill}
                              </span>
                              
                              {/* Direct Practice Link */}
                              {!task.completed && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // Use the task's skill or default to a general practice
                                    const practiceSkill = ['All Skills', 'Assessment', 'Varies', 'Full Stack', 'General'].includes(task.skill) 
                                      ? (weakestSkill?.name || 'DSA') 
                                      : task.skill;
                                    handleStartPractice(practiceSkill, task.id, week.number);
                                  }}
                                  className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10"
                                >
                                  <Play className="w-3 h-3 mr-1" />
                                  Start Practice
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );})}
                  </div>
                </div>
              </div>
            </div>
          )})}
        </div>

        {/* Summary */}
        <div className="card-surface p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Roadmap Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl font-bold text-foreground">{totalWeeks}</p>
              <p className="text-sm text-muted-foreground">Weeks</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-primary">{mandatoryTasks}</p>
              <p className="text-sm text-muted-foreground">Mandatory Tasks</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-muted-foreground">{optionalTasks}</p>
              <p className="text-sm text-muted-foreground">Optional Tasks</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-ready">~{Math.round(totalHours)}h</p>
              <p className="text-sm text-muted-foreground">Total Time</p>
            </div>
          </div>
        </div>

        {/* Course Recommendations */}
        <CourseRecommendations maxItems={3} />
      </div>
      
      {/* Regulation Lock Modal */}
      <RegulationLockModal
        isOpen={lockModal.isOpen}
        onClose={() => setLockModal({ ...lockModal, isOpen: false })}
        title={lockModal.title}
        reason={lockModal.reason}
        message={lockModal.message}
        robotMessage={lockModal.robotMessage}
        requirements={lockModal.requirements}
        actionLabel="Continue Learning"
        onActionClick={() => {
          setLockModal({ ...lockModal, isOpen: false });
          // Scroll to current week
          const currentWeekElement = document.querySelector('[data-current-week="true"]');
          if (currentWeekElement) {
            currentWeekElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }}
      />
    </MainLayout>
  );
};

export default Roadmap;
