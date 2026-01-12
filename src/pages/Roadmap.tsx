import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { AIInsight } from "@/components/shared/AIInsight";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Button } from "@/components/ui/button";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { Map, CheckCircle, Circle, Clock, ArrowRight, Loader2, RefreshCw, Sparkles, Plus } from "lucide-react";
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

  const weakestSkill = getWeakestSkill();

  // Generate roadmap from context or create dynamic one based on skills
  useEffect(() => {
    if (roadmap?.weeks) {
      // Use roadmap from API
      const formattedWeeks = roadmap.weeks.map((week: any) => ({
        number: week.weekNumber,
        focus: week.focus,
        progress: week.progress || 0,
        tasks: week.tasks.map((task: any) => ({
          id: task._id || task.id,
          title: task.title,
          reason: task.reason || 'Improve your skills',
          duration: task.duration || '1h',
          type: task.type || 'mandatory',
          completed: task.completed || false,
          skill: task.skill || 'General'
        }))
      }));
      setLocalRoadmap(formattedWeeks);
    } else {
      // Generate dynamic roadmap based on current skills
      generateDynamicRoadmap();
    }
  }, [roadmap, skills]);

  const generateDynamicRoadmap = () => {
    const weakSkills = skills.filter(s => s.status === 'weak');
    const developingSkills = skills.filter(s => s.status === 'developing');
    const strongSkills = skills.filter(s => s.status === 'strong');

    const generatedWeeks: Week[] = [];

    // Week 1: Focus on weakest skill
    if (weakSkills.length > 0) {
      const target = weakSkills[0];
      generatedWeeks.push({
        number: 1,
        focus: `${target.name} Foundations`,
        progress: 0,
        tasks: [
          { id: '1', title: `Complete ${target.name} fundamentals course`, reason: `Your ${target.name} is at ${target.mastery}% mastery`, duration: '3h', type: 'mandatory', completed: false, skill: target.name },
          { id: '2', title: `Practice ${target.name} exercises`, reason: `Build confidence from ${target.confidence}%`, duration: '2h', type: 'mandatory', completed: false, skill: target.name },
          { id: '3', title: `Build a mini project with ${target.name}`, reason: 'Apply learning in real context', duration: '4h', type: 'mandatory', completed: false, skill: target.name },
        ]
      });
    }

    // Week 2: Developing skills
    if (developingSkills.length > 0) {
      const target = developingSkills[0];
      generatedWeeks.push({
        number: generatedWeeks.length + 1,
        focus: `${target.name} Improvement`,
        progress: 0,
        tasks: [
          { id: '4', title: `Advanced ${target.name} techniques`, reason: `Push ${target.name} from developing to strong`, duration: '3h', type: 'mandatory', completed: false, skill: target.name },
          { id: '5', title: `${target.name} best practices review`, reason: 'Improve stability and retention', duration: '1.5h', type: 'mandatory', completed: false, skill: target.name },
          { id: '6', title: `Code review ${target.name} patterns`, reason: 'Learn from others', duration: '1h', type: 'optional', completed: false, skill: target.name },
        ]
      });
    }

    // Week 3: Algorithm practice (if applicable)
    const algoSkill = skills.find(s => s.name.toLowerCase().includes('algorithm') || s.name.toLowerCase().includes('data structure'));
    if (algoSkill && algoSkill.status !== 'strong') {
      generatedWeeks.push({
        number: generatedWeeks.length + 1,
        focus: 'Algorithm Practice',
        progress: 0,
        tasks: [
          { id: '7', title: 'Complete 10 coding problems', reason: `Algorithm confidence at ${algoSkill.confidence}%`, duration: '5h', type: 'mandatory', completed: false, skill: algoSkill.name },
          { id: '8', title: 'Timed coding challenges', reason: 'Build speed and confidence', duration: '2h', type: 'mandatory', completed: false, skill: algoSkill.name },
          { id: '9', title: 'Study complexity analysis', reason: 'Understand Big O', duration: '1.5h', type: 'optional', completed: false, skill: algoSkill.name },
        ]
      });
    }

    // Week 4: Integration
    generatedWeeks.push({
      number: generatedWeeks.length + 1,
      focus: 'Integration & Review',
      progress: 0,
      tasks: [
        { id: '10', title: 'Build a portfolio project', reason: 'Combine all learned skills', duration: '8h', type: 'mandatory', completed: false, skill: 'All Skills' },
        { id: '11', title: 'Run readiness simulation', reason: 'Test overall improvement', duration: '1h', type: 'mandatory', completed: false, skill: 'Assessment' },
        { id: '12', title: 'Review and refine weak areas', reason: 'Final preparation', duration: '2h', type: 'optional', completed: false, skill: 'Varies' },
      ]
    });

    setLocalRoadmap(generatedWeeks);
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
    } catch (error) {
      console.error('Failed to regenerate roadmap:', error);
      generateDynamicRoadmap();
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
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
              <Map className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Personalized Roadmap</h1>
              <p className="text-muted-foreground">
                AI-generated learning plan that adapts to your weaknesses.
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={handleRegenerateRoadmap}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Regenerate
          </Button>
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

          {localRoadmap.map((week, weekIndex) => (
            <div key={week.number} className="relative animate-slide-up" style={{ animationDelay: `${weekIndex * 100}ms` }}>
              {/* Week marker */}
              <div className="flex items-start gap-4">
                <div className={cn(
                  "relative z-10 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold",
                  week.progress === 100 ? "bg-ready text-ready-foreground" :
                  week.progress > 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                )}>
                  {week.progress === 100 ? <CheckCircle className="w-6 h-6" /> : week.number}
                </div>
                
                <div className="flex-1 space-y-4">
                  {/* Week header */}
                  <div className="card-surface p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        Week {week.number}: {week.focus}
                      </h2>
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
                    {week.tasks.map((task) => (
                      <div 
                        key={task.id} 
                        className={cn(
                          "card-surface p-4 transition-all duration-200",
                          task.completed && "opacity-60 bg-ready/5"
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
                            <div className="flex items-start justify-between gap-4">
                              <h3 className={cn(
                                "font-medium",
                                task.completed ? "text-muted-foreground line-through" : "text-foreground"
                              )}>
                                {task.title}
                              </h3>
                              <div className="flex items-center gap-2 flex-shrink-0">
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
                            
                            <span className="inline-block text-xs bg-secondary px-2 py-0.5 rounded text-muted-foreground">
                              {task.skill}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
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
      </div>
    </MainLayout>
  );
};

export default Roadmap;
