import { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { Brain, Sparkles, Target, TrendingUp, Activity, Award, ArrowRight, Code2, Lightbulb } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';
import { cognitiveApi, type CognitiveStats } from '../lib/cognitiveApi';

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
              <h1 className="text-3xl font-bold text-foreground">Cognitive Lab</h1>
              <p className="text-muted-foreground">Measure the gap between thinking and coding</p>
            </div>
          </div>
        </div>

        {/* Innovation Banner */}
        <div className="card-surface p-6 border-2 border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <div className="flex items-start gap-4">
            <Sparkles className="w-8 h-8 text-primary shrink-0 mt-1" />
            <div className="flex-1">
              <h2 className="text-xl font-semibold mb-2">Thought-to-Code Alignment Engine</h2>
              <p className="text-muted-foreground mb-4">
                Capture your approach BEFORE coding, then see how well your implementation matches your plan. 
                Our AI analyzes the alignment and reveals discipline gaps that predict interview performance.
              </p>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span>Planning Analysis</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span>Implementation Quality</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                  <span>Drift Detection</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                  <span>SkillTwin Updates</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cognitive Metrics Dashboard */}
        {!loading && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Planning Maturity */}
            <div className="card-surface p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <span className={`text-2xl font-bold ${getScoreColor(stats.cognitiveMetrics.planningMaturity)}`}>
                  {Math.round(stats.cognitiveMetrics.planningMaturity)}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Planning Maturity</h3>
              <p className="text-sm text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.planningMaturity)}
              </p>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.planningMaturity}%` }}
                />
              </div>
            </div>

            {/* Execution Discipline */}
            <div className="card-surface p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-950 flex items-center justify-center">
                  <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <span className={`text-2xl font-bold ${getScoreColor(stats.cognitiveMetrics.executionDiscipline)}`}>
                  {Math.round(stats.cognitiveMetrics.executionDiscipline)}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Execution Discipline</h3>
              <p className="text-sm text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.executionDiscipline)}
              </p>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.executionDiscipline}%` }}
                />
              </div>
            </div>

            {/* Problem-Solving Stability */}
            <div className="card-surface p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-950 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <span className={`text-2xl font-bold ${getScoreColor(stats.cognitiveMetrics.problemSolvingStability)}`}>
                  {Math.round(stats.cognitiveMetrics.problemSolvingStability)}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Problem Solving Stability</h3>
              <p className="text-sm text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.problemSolvingStability)}
              </p>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.problemSolvingStability}%` }}
                />
              </div>
            </div>

            {/* Interview Readiness */}
            <div className="card-surface p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-950 flex items-center justify-center">
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <span className={`text-2xl font-bold ${getScoreColor(stats.cognitiveMetrics.interviewReadinessFactor)}`}>
                  {Math.round(stats.cognitiveMetrics.interviewReadinessFactor)}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Interview Readiness</h3>
              <p className="text-sm text-muted-foreground">
                {getScoreLabel(stats.cognitiveMetrics.interviewReadinessFactor)}
              </p>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${stats.cognitiveMetrics.interviewReadinessFactor}%` }}
                />
              </div>
            </div>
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
          <div className="card-surface p-6 hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate('/cognitive/practice')}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Brain className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
                  Alignment Engine
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Capture your thought process before coding, then see how well your implementation matches your plan.
                </p>
                <Button className="gap-2">
                  Start Session
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Code Mirror */}
          <div className="card-surface p-6 hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate('/cognitive/mirror')}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950 flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-900 transition-colors">
                <Code2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Code Mirror
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Step-by-step execution visualization to see where your code diverges from your planned approach.
                </p>
                <Button variant="outline" className="gap-2">
                  Open Mirror
                  <Code2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Pressure Emulator */}
          <div className="card-surface p-6 hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate('/cognitive/pressure')}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center group-hover:bg-red-200 dark:group-hover:bg-red-900 transition-colors">
                <Activity className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  Pressure Emulator
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Timed challenges that simulate interview pressure. Track stress patterns and performance under time constraints.
                </p>
                <Button variant="outline" className="gap-2 border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950">
                  Start Challenge
                  <Activity className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* View History - Separate Row */}
        <div className="card-surface p-6 hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate('/cognitive/history')}>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950 flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-900 transition-colors">
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                Session History & Analytics
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Review all past sessions, track your alignment trends, and see how your cognitive metrics have evolved over time.
              </p>
              <Button variant="outline" className="gap-2">
                View History
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Insights Section */}
        {!loading && stats && stats.improvements.commonStrengths.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths */}
            <div className="card-surface p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-green-600" />
                Common Strengths
              </h3>
              <ul className="space-y-2">
                {stats.improvements.commonStrengths.slice(0, 5).map((strength, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2 shrink-0"></div>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas to Improve */}
            <div className="card-surface p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-amber-600" />
                Focus Areas
              </h3>
              <ul className="space-y-2">
                {stats.improvements.commonWeaknesses.slice(0, 5).map((weakness, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0"></div>
                    <span>{weakness}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && stats && stats.sessionStats.totalSessions === 0 && (
          <div className="card-surface p-12 text-center">
            <Brain className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Start Your First Alignment Session</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Begin measuring the gap between your thinking and coding. Each session helps SkillTwin understand your cognitive patterns better.
            </p>
            <Button onClick={() => navigate('/cognitive/practice')} className="gap-2">
              <Brain className="w-4 h-4" />
              Start First Session
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
