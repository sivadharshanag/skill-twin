import { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { Brain, Sparkles, Target, TrendingUp, Activity, Award, ArrowRight, Code2, Lightbulb } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';
import { cognitiveApi, type CognitiveStats } from '../lib/cognitiveApi';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../components/ui/tooltip';

export default function CognitiveLab() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<CognitiveStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await cognitiveApi.getStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    if (score >= 50) return 'Developing';
    return 'Needs Work';
  };

  return (
    <MainLayout>
      <div className="space-y-8 p-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Brain className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Practice Lab</h1>
              <p className="text-muted-foreground">Plan your approach, then code - see if you follow through</p>
            </div>
          </div>
        </div>

        {/* Cognitive Metrics Dashboard */}
        {!loading && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Planning Skills */}
            <TooltipProvider>
            <div className="card-surface p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center">
                  <Lightbulb className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <span className={`text-xl font-bold ${getScoreColor(stats.cognitiveMetrics.planningMaturity)}`}>
                  {Math.round(stats.cognitiveMetrics.planningMaturity)}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="font-semibold text-sm mb-1 cursor-help">Planning Skills</h3>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">How well you think through problems before coding. Higher scores mean better planning.</p>
                </TooltipContent>
              </Tooltip>
              <p className="text-xs text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.planningMaturity)}
              </p>
              <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.planningMaturity}%` }}
                />
              </div>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-950 flex items-center justify-center">
                  <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
                </div>
                <span className={`text-xl font-bold ${getScoreColor(stats.cognitiveMetrics.executionDiscipline)}`}>
                  {Math.round(stats.cognitiveMetrics.executionDiscipline)}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="font-semibold text-sm mb-1 cursor-help">Code Quality</h3>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">How well you execute your plan. Tracks if you stick to your approach or get distracted.</p>
                </TooltipContent>
              </Tooltip>
              <p className="text-xs text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.executionDiscipline)}
              </p>
              <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.executionDiscipline}%` }}
                />
              </div>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950 flex items-center justify-center">
                  <Activity className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
                <span className={`text-xl font-bold ${getScoreColor(stats.cognitiveMetrics.problemSolvingStability)}`}>
                  {Math.round(stats.cognitiveMetrics.problemSolvingStability)}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="font-semibold text-sm mb-1 cursor-help">Consistency</h3>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">How steady your performance is across different problems. Recruiters value consistency.</p>
                </TooltipContent>
              </Tooltip>
              <p className="text-xs text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.problemSolvingStability)}
              </p>
              <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.problemSolvingStability}%` }}
                />
              </div>
            </div>

            {/* Interview Readiness */}
            <div className="card-surface p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 flex items-center justify-center">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <span className={`text-xl font-bold ${getScoreColor(stats.cognitiveMetrics.interviewReadinessFactor)}`}>
                  {Math.round(stats.cognitiveMetrics.interviewReadinessFactor)}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="font-semibold text-sm mb-1 cursor-help">Interview Readiness</h3>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">Overall score combining planning, execution, and consistency. This predicts interview success.</p>
                </TooltipContent>
              </Tooltip>
              <p className="text-xs text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.interviewReadinessFactor)}
              </p>
              <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.interviewReadinessFactor}%` }}
                />
              </div>
            </div>
            </TooltipProvider>
          </div>
        )}

        {/* Session Stats */}
        {!loading && stats && stats.sessionStats.totalSessions > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-surface p-6">
              <div className="flex items-center gap-3 mb-4">
                <Code2 className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Total Sessions</h3>
              </div>
              <p className="text-3xl font-bold">{stats.sessionStats.totalSessions}</p>
              <p className="text-sm text-muted-foreground mt-1">Alignment sessions completed</p>
            </div>

            <div className="card-surface p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold">Average Alignment</h3>
              </div>
              <p className="text-3xl font-bold">{stats.sessionStats.averageAlignment}%</p>
              <p className="text-sm text-muted-foreground mt-1">Thought-to-code match</p>
            </div>

            <div className="card-surface p-6">
              <div className="flex items-center gap-3 mb-4">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="font-semibold">Recent Progress</h3>
              </div>
              <p className={`text-3xl font-bold ${stats.improvements.planningProgress >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {stats.improvements.planningProgress > 0 ? '+' : ''}{Math.round(stats.improvements.planningProgress)}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">Alignment improvement</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Start New Session */}
          <div className="relative border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card rounded-xl p-6 hover:shadow-2xl hover:border-primary/50 transition-all cursor-pointer group overflow-hidden" onClick={() => navigate('/cognitive/practice')}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center group-hover:bg-primary/25 transition-colors shadow-lg">
                <Brain className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
                  Alignment Engine
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Capture your thought process before coding, then see how well your implementation matches your plan.
                </p>
                <Button className="gap-2 shadow-md">
                  Start Session
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Code Mirror */}
          <div className="relative border-2 border-blue-500/30 bg-gradient-to-br from-blue-500/5 via-card to-card rounded-xl p-6 hover:shadow-2xl hover:border-blue-500/50 transition-all cursor-pointer group overflow-hidden" onClick={() => navigate('/cognitive/mirror')}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950 flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-900 transition-colors shadow-lg">
                <Code2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Code Mirror
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Step-by-step execution visualization to see where your code diverges from your planned approach.
                </p>
                <Button variant="outline" className="gap-2 border-blue-300 dark:border-blue-700 shadow-md">
                  Open Mirror
                  <Code2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Pressure Emulator */}
          <div className="relative border-2 border-red-500/30 bg-gradient-to-br from-red-500/5 via-card to-card rounded-xl p-6 hover:shadow-2xl hover:border-red-500/50 transition-all cursor-pointer group overflow-hidden" onClick={() => navigate('/cognitive/pressure')}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center group-hover:bg-red-200 dark:group-hover:bg-red-900 transition-colors shadow-lg">
                <Activity className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  Pressure Emulator
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Timed challenges that simulate interview pressure. Track stress patterns and performance under time constraints.
                </p>
                <Button variant="outline" className="gap-2 border-red-300 dark:border-red-700 shadow-md hover:bg-red-50 dark:hover:bg-red-950">
                  Start Challenge
                  <Activity className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
