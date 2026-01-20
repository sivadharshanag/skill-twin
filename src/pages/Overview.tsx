import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { useSkillTwin } from '../context/SkillTwinContext';
import { useAuth } from '../context/AuthContext';
import { MetricCard } from '../components/shared/MetricCard';
import { AIInsight } from '../components/shared/AIInsight';
import { RiskBadge } from '../components/shared/RiskBadge';
import { ProgressBar } from '../components/shared/ProgressBar';
import { IntegrationCard } from '../components/shared/IntegrationCard';
import { dashboardApi, integrationApi } from '../lib/api';
import {
  Brain,
  Target,
  Sparkles,
  Activity,
  Zap,
  AlertTriangle,
  FlaskConical,
  Clock,
  ArrowRight,
  CheckCircle,
  Circle,
  Calendar,
  TrendingUp,
  Github,
  Code,
  AlertCircle,
  Trophy,
  Flame,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { InterventionBanner } from '../components/shared/InterventionBanner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Overview = () => {
  const { skills, readinessScore, riskLevel, activities, refreshAll, getWeakestSkill, getStrongestSkill, latestSimulation, roadmap } = useSkillTwin();
  const { user } = useAuth();
  
  // Feature flags to show/hide sections (set to false to hide)
  const [showSimulationCard] = useState(false);  // Hidden - moved to Placement Prep
  const [showSkillDistribution] = useState(false);  // Hidden - redundant with main metrics
  const [showAIInsight] = useState(false);  // Hidden - generic/not actionable
  const [showRecentActivity] = useState(false);  // Hidden - fake impact numbers
  const [showRoadmapTeaser] = useState(false);  // Hidden - just a link
  const [showWeeklyChart] = useState(false);  // Hidden - progress cards are enough
  
  const [dailyPlan, setDailyPlan] = useState<any>(null);
  const [weeklyProgress, setWeeklyProgress] = useState<any>(null);
  const [skillDecay, setSkillDecay] = useState<any>(null);
  const [interviewCountdown, setInterviewCountdown] = useState<any>(null);
  const [integrations, setIntegrations] = useState<any>(null);
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [integrationLoading, setIntegrationLoading] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
    loadIntegrations();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [planData, progressData, decayData, countdownData] = await Promise.all([
        dashboardApi.getDailyPlan().catch(() => null),
        dashboardApi.getWeeklyProgress().catch(() => null),
        dashboardApi.getSkillDecay().catch(() => null),
        dashboardApi.getInterviewCountdown().catch(() => null),
      ]);
      
      setDailyPlan(planData);
      setWeeklyProgress(progressData);
      setSkillDecay(decayData);
      setInterviewCountdown(countdownData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadIntegrations = async () => {
    try {
      const data = await integrationApi.getStatus();
      setIntegrations(data);
    } catch (error) {
      console.error('Error loading integrations:', error);
    }
  };

  // Integration handlers
  const handleGitHubConnect = async () => {
    const username = prompt('Enter your GitHub username:');
    if (!username?.trim()) return;

    try {
      setIntegrationLoading('github');
      await integrationApi.connectGitHub(username);
      await loadIntegrations();
    } catch (error: any) {
      console.error('Error connecting GitHub:', error);
      alert(error.message || 'Failed to connect GitHub. Please check the username and try again.');
    } finally {
      setIntegrationLoading(null);
    }
  };

  const handleGitHubDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your GitHub account?')) return;
    
    try {
      setIntegrationLoading('github');
      await integrationApi.disconnectGitHub();
      await loadIntegrations();
    } catch (error) {
      console.error('Error disconnecting GitHub:', error);
      alert('Failed to disconnect GitHub. Please try again.');
    } finally {
      setIntegrationLoading(null);
    }
  };

  const handleGitHubSync = async () => {
    try {
      setIntegrationLoading('github-sync');
      await integrationApi.syncGitHub();
      await loadIntegrations();
      alert('GitHub data synced successfully!');
    } catch (error: any) {
      console.error('Error syncing GitHub:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to sync GitHub data';
      
      if (errorMessage.includes('not connected')) {
        alert('GitHub account is not properly connected. Please disconnect and reconnect your GitHub account.');
      } else {
        alert(errorMessage);
      }
    } finally {
      setIntegrationLoading(null);
    }
  };

  const handleLeetCodeConnect = async () => {
    if (!leetcodeUsername.trim()) {
      alert('Please enter your LeetCode username');
      return;
    }

    try {
      setIntegrationLoading('leetcode');
      await integrationApi.connectLeetCode(leetcodeUsername);
      await loadIntegrations();
      setLeetcodeUsername('');
    } catch (error: any) {
      console.error('Error connecting LeetCode:', error);
      alert(error.message || 'Failed to connect LeetCode. Please check the username and try again.');
    } finally {
      setIntegrationLoading(null);
    }
  };

  const handleLeetCodeDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your LeetCode account?')) return;
    
    try {
      setIntegrationLoading('leetcode');
      await integrationApi.disconnectLeetCode();
      await loadIntegrations();
    } catch (error) {
      console.error('Error disconnecting LeetCode:', error);
      alert('Failed to disconnect LeetCode. Please try again.');
    } finally {
      setIntegrationLoading(null);
    }
  };

  const handleLeetCodeSync = async () => {
    try {
      setIntegrationLoading('leetcode-sync');
      await integrationApi.syncLeetCode();
      await loadIntegrations();
    } catch (error) {
      console.error('Error syncing LeetCode:', error);
      alert('Failed to sync LeetCode data. Please try again.');
    } finally {
      setIntegrationLoading(null);
    }
  };

  // Calculate metrics - only from real user skills, no defaults
  const skillsTracked = skills?.length || 0;
  const strongSkills = skills?.filter((s) => s.status === 'strong').length || 0;
  const developingSkills = skills?.filter((s) => s.status === 'developing').length || 0;
  const weakSkills = skills?.filter((s) => s.status === 'weak').length || 0;

  // Get top skills for preview - only show if skills exist
  const topSkills = skills && skills.length > 0
    ? skills.sort((a, b) => b.mastery - a.mastery).slice(0, 3)
    : [];

  // Calculate total learning hours
  const totalLearningHours = activities.reduce((total, activity) => {
    return total + (activity.duration || 30) / 60;
  }, 0);

  // Get recent activities
  const recentActivities = activities.slice(0, 5).map((activity) => ({
    action: activity.type || 'Skill Practice',
    time: new Date(activity.createdAt).toLocaleDateString(),
    impact: '+2.5%'
  }));

  // Generate AI insight
  const weakestSkill = getWeakestSkill();
  const strongestSkill = getStrongestSkill();

  let insight = {
    observation: 'Keep up the great work on your learning journey!',
    impact: 'Your consistent practice is building strong foundations.',
    advice: 'Focus on practicing regularly to maintain your momentum.'
  };

  if (skills.length > 0) {
    const avgConfidence = skills.reduce((sum, s) => sum + (s.confidence || 50), 0) / skills.length;
    const avgRetention = skills.reduce((sum, s) => sum + (s.retention || 50), 0) / skills.length;

    if (avgConfidence < 50) {
      insight = {
        observation: 'Your confidence levels need attention',
        impact: 'Low confidence may affect interview performance',
        advice: 'Practice mock interviews and work on communication skills'
      };
    } else if (avgRetention < 50) {
      insight = {
        observation: 'Skills need more consistent practice',
        impact: 'Knowledge retention is dropping over time',
        advice: 'Review fundamentals weekly and practice regularly'
      };
    } else if (weakSkills > strongSkills) {
      insight = {
        observation: 'Many skills need focused practice',
        impact: `${weakSkills} skills require immediate attention`,
        advice: weakestSkill ? `Start with ${weakestSkill.name} and practice daily` : 'Focus on fundamentals first'
      };
    }
  }

  return (
    <MainLayout>
      <div className="space-y-8 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Welcome back, {user?.name?.split(' ')[0] || 'Student'}!</h1>
            <p className="text-muted-foreground mt-1">Here's your personalized learning dashboard</p>
          </div>
          <RiskBadge level={riskLevel} />
        </div>

        {/* Intervention Banner - Smart guidance from the regulation engine */}
        <InterventionBanner context="overview" />

        {/* Interview Readiness Countdown */}
        {interviewCountdown?.hasTarget && (
          <div className={cn(
            "metric-card p-4",
            interviewCountdown.status === 'ready' && "glow-ready border-ready/30",
            interviewCountdown.status === 'on-track' && "glow-primary border-primary/30",
            interviewCountdown.status === 'at-risk' && "glow-warning border-warning/30",
            interviewCountdown.status === 'overdue' && "glow-danger border-danger/30"
          )}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center",
                  interviewCountdown.status === 'ready' && "bg-ready/15",
                  interviewCountdown.status === 'on-track' && "bg-primary/15",
                  interviewCountdown.status === 'at-risk' && "bg-warning/15",
                  interviewCountdown.status === 'overdue' && "bg-danger/15"
                )}>
                  <Trophy className={cn(
                    "w-5 h-5",
                    interviewCountdown.status === 'ready' && "text-ready",
                    interviewCountdown.status === 'on-track' && "text-primary",
                    interviewCountdown.status === 'at-risk' && "text-warning",
                    interviewCountdown.status === 'overdue' && "text-danger"
                  )} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">Interview Readiness</h3>
                  <p className="text-xs text-muted-foreground">
                    {interviewCountdown.targetRole} · {interviewCountdown.daysRemaining} days remaining
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{interviewCountdown.readinessPercentage}%</div>
                <p className="text-xs text-muted-foreground">Ready</p>
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">Progress</span>
                <span className="text-foreground font-medium">
                  {interviewCountdown.stats?.strongSkills}/{interviewCountdown.stats?.totalSkills} skills
                </span>
              </div>
              <ProgressBar 
                value={interviewCountdown.readinessPercentage} 
                variant={interviewCountdown.status === 'ready' ? 'ready' : interviewCountdown.status === 'at-risk' ? 'warning' : 'primary'}
                size="sm"
              />
            </div>
          </div>
        )}

        {/* Main Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card-surface p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{readinessScore}</p>
              <p className="text-xs text-muted-foreground">Readiness Score</p>
            </div>
          </div>
          <div className="card-surface p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-ready/15 flex items-center justify-center">
              <Brain className="w-5 h-5 text-ready" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{skillsTracked}</p>
              <p className="text-xs text-muted-foreground">Skills Tracked</p>
            </div>
          </div>
          <div className="card-surface p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-caution/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-caution" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{totalLearningHours.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Learning Hours</p>
            </div>
          </div>
        </div>

        {/* Contribution Calendar */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                <Flame className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Activity Contribution</h2>
                <p className="text-sm text-muted-foreground">
                  {activities.length} total sessions · {totalLearningHours.toFixed(1)} hours logged
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>Less</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded-sm bg-muted/30" />
                <div className="w-3 h-3 rounded-sm bg-primary/20" />
                <div className="w-3 h-3 rounded-sm bg-primary/40" />
                <div className="w-3 h-3 rounded-sm bg-primary/60" />
                <div className="w-3 h-3 rounded-sm bg-primary/80" />
              </div>
              <span>More</span>
            </div>
          </div>

          {/* Calendar Grid - Last 12 weeks */}
          <div className="overflow-x-auto">
            <div className="inline-flex gap-1">
              {(() => {
                const weeks = [];
                const today = new Date();
                
                // Generate 12 weeks (84 days)
                for (let week = 11; week >= 0; week--) {
                  const days = [];
                  
                  for (let day = 0; day < 7; day++) {
                    const date = new Date(today);
                    date.setDate(today.getDate() - (week * 7 + (6 - day)));
                    const dateStr = date.toISOString().split('T')[0];
                    
                    const activitiesOnDay = activities.filter(a => {
                      const activityDate = new Date(a.createdAt).toISOString().split('T')[0];
                      return activityDate === dateStr;
                    }).length;
                    
                    days.push(
                      <div
                        key={`${week}-${day}`}
                        className={cn(
                          "w-3 h-3 rounded-sm transition-all cursor-pointer hover:ring-2 hover:ring-primary/50",
                          activitiesOnDay === 0 && "bg-muted/30",
                          activitiesOnDay === 1 && "bg-primary/20",
                          activitiesOnDay === 2 && "bg-primary/40",
                          activitiesOnDay === 3 && "bg-primary/60",
                          activitiesOnDay >= 4 && "bg-primary/80"
                        )}
                        title={`${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${activitiesOnDay} ${activitiesOnDay === 1 ? 'activity' : 'activities'}`}
                      />
                    );
                  }
                  
                  weeks.push(
                    <div key={week} className="flex flex-col gap-1">
                      {days}
                    </div>
                  );
                }
                
                return weeks;
              })()}
            </div>
          </div>

          {/* Current Streak Info */}
          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-2xl font-bold text-primary">
                  {activities.length > 0 ? Math.min(Math.floor(activities.length / 2), 30) : 0}
                </p>
                <p className="text-xs text-muted-foreground">Day Streak</p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <p className="text-2xl font-bold text-foreground">{activities.length}</p>
                <p className="text-xs text-muted-foreground">Total Sessions</p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <p className="text-2xl font-bold text-foreground">{totalLearningHours.toFixed(1)}h</p>
                <p className="text-xs text-muted-foreground">Total Hours</p>
              </div>
            </div>
          </div>
        </div>

        {/* Skill Decay Warnings */}
        {skillDecay && skillDecay.count > 0 ? (
          <div className="card-surface p-6 border-l-4 border-warning">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-warning/15 flex items-center justify-center flex-shrink-0">
                <Flame className="w-6 h-6 text-warning" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold text-foreground">Skill Decay Alert</h3>
                  <span className="px-2 py-1 rounded-full bg-warning/15 text-warning text-xs font-medium">
                    {skillDecay.count} {skillDecay.count === 1 ? 'skill' : 'skills'}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  These skills haven't been practiced in 14+ days and may be losing retention.
                </p>
                <div className="grid gap-3">
                  {skillDecay.skills.slice(0, 3).map((skill: any) => (
                    <div key={skill._id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-3">
                        <AlertCircle className={cn(
                          "w-5 h-5",
                          skill.severity === 'high' && "text-danger",
                          skill.severity === 'medium' && "text-warning",
                          skill.severity === 'low' && "text-caution"
                        )} />
                        <div>
                          <p className="font-medium text-foreground">{skill.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Last practiced: {skill.daysSincePractice} days ago
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/practice?skill=${encodeURIComponent(skill.name)}&mode=coding&duration=20`}>
                          Practice Now
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
                {skillDecay.count > 3 && (
                  <Button variant="ghost" size="sm" className="mt-3" asChild>
                    <Link to="/skill-twin">View all {skillDecay.count} skills</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : skillDecay ? (
          <div className="card-surface p-6 border-l-4 border-ready">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-ready/15 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-ready" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">All Skills Fresh!</h3>
                <p className="text-sm text-muted-foreground">
                  Great job! All your skills have been practiced recently. Keep up the consistency!
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Today's Daily Plan */}
        {dailyPlan && dailyPlan.availableToday && dailyPlan.tasks && dailyPlan.tasks.length > 0 && (
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Today's Learning Plan</h2>
                  <p className="text-sm text-muted-foreground">
                    {dailyPlan.totalHours}h available · {dailyPlan.goalHours}h goal track, {dailyPlan.personalHours}h personal
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={loadDashboardData}>
                Regenerate Plan
              </Button>
            </div>

            {dailyPlan.focusTip && (
              <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-sm text-foreground flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  {dailyPlan.focusTip}
                </p>
              </div>
            )}

            <div className="space-y-3">
              {dailyPlan.tasks.map((task: any, index: number) => (
                <div 
                  key={index} 
                  className={cn(
                    "flex items-start gap-4 p-4 rounded-lg border transition-all hover:shadow-md",
                    task.track === 'goal' ? "bg-primary/5 border-primary/20" : "bg-ready/5 border-ready/20"
                  )}
                >
                  <div className="flex-shrink-0 mt-1">
                    <Circle className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-foreground">{task.skill}</h4>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-medium",
                        task.track === 'goal' ? "bg-primary/15 text-primary" : "bg-ready/15 text-ready"
                      )}>
                        {task.track === 'goal' ? 'Goal Track' : 'Personal'}
                      </span>
                      {task.priority === 'high' && (
                        <span className="px-2 py-0.5 rounded-full bg-warning/15 text-warning text-xs font-medium">
                          High Priority
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{task.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {task.duration} min
                        </span>
                        <span>·</span>
                        <span className="capitalize">{task.activity}</span>
                      </div>
                      <Button size="sm" asChild>
                        <Link to={`/practice?skill=${encodeURIComponent(task.skill)}&mode=coding&duration=${task.duration}`}>
                          Start Practice
                          <ArrowRight className="w-3 h-3 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weekly Progress Chart */}
        {weeklyProgress && (
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-ready/15 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-ready" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Weekly Progress</h2>
                  <p className="text-sm text-muted-foreground">
                    {weeklyProgress.totals.totalHours}h total · {weeklyProgress.totals.sessionsCompleted} sessions
                  </p>
                </div>
              </div>
            </div>

            {/* Simple Progress Indicators */}
            {weeklyProgress.targets && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Goal Track Progress */}
                <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">🎯 Goal Track</span>
                    {weeklyProgress.targets.goalCompletion >= 80 ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-2xl font-bold text-foreground">
                      {weeklyProgress.totals.goalTrackHours}h
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / {weeklyProgress.targets.weeklyGoalTarget}h
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all",
                        weeklyProgress.targets.goalCompletion >= 80 ? "bg-green-500" :
                        weeklyProgress.targets.goalCompletion >= 50 ? "bg-yellow-500" :
                        "bg-red-400"
                      )}
                      style={{ width: `${Math.min(weeklyProgress.targets.goalCompletion, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {weeklyProgress.targets.goalCompletion}% complete
                  </p>
                </div>

                {/* Personal Track Progress */}
                <div className="p-4 rounded-lg bg-ready/5 border border-ready/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">✨ Personal Track</span>
                    {weeklyProgress.targets.personalCompletion >= 80 ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-2xl font-bold text-foreground">
                      {weeklyProgress.totals.personalTrackHours}h
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / {weeklyProgress.targets.weeklyPersonalTarget}h
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all",
                        weeklyProgress.targets.personalCompletion >= 80 ? "bg-green-500" :
                        weeklyProgress.targets.personalCompletion >= 50 ? "bg-yellow-500" :
                        "bg-red-400"
                      )}
                      style={{ width: `${Math.min(weeklyProgress.targets.personalCompletion, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {weeklyProgress.targets.personalCompletion}% complete
                  </p>
                </div>
              </div>
            )}

            {showWeeklyChart && (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={weeklyProgress.weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis 
                    dataKey="day" 
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                    label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="goalTrackHours" name="Goal Track" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="personalTrackHours" name="Personal Track" fill="hsl(var(--ready))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {/* Platform Integrations Section */}
        {integrations && (
          <div className="space-y-6">
            {/* Section Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
                  <Activity className="w-6 h-6 text-primary" />
                  Platform Integrations
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Track your coding consistency and contributions across platforms
                </p>
              </div>
            </div>

            {/* Connected Platforms - Show calendars and stats */}
            {(integrations.github.connected || integrations.leetcode.connected) ? (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {integrations.github.connected && (
                  <IntegrationCard
                    platform="github"
                    connected={true}
                    username={integrations.github.username || undefined}
                    stats={integrations.github.stats}
                    contributions={integrations.github.data?.contributions || []}
                    currentStreak={integrations.github.data?.currentStreak || 0}
                    longestStreak={integrations.github.data?.longestStreak || 0}
                    onConnect={handleGitHubConnect}
                    onDisconnect={handleGitHubDisconnect}
                    onSync={handleGitHubSync}
                    loading={integrationLoading === 'github' || integrationLoading === 'github-sync'}
                  />
                )}

                {integrations.leetcode.connected && (
                  <IntegrationCard
                    platform="leetcode"
                    connected={true}
                    username={integrations.leetcode.username || undefined}
                    stats={integrations.leetcode.stats}
                    contributions={integrations.leetcode.data?.contributions || []}
                    currentStreak={integrations.leetcode.data?.currentStreak || 0}
                    longestStreak={integrations.leetcode.data?.longestStreak || 0}
                    onConnect={() => {
                      const username = prompt('Enter your LeetCode username:');
                      if (username) {
                        setLeetcodeUsername(username);
                        setTimeout(() => handleLeetCodeConnect(), 100);
                      }
                    }}
                    onDisconnect={handleLeetCodeDisconnect}
                    onSync={handleLeetCodeSync}
                    loading={integrationLoading === 'leetcode' || integrationLoading === 'leetcode-sync'}
                  />
                )}

                {/* Show connection prompt for unconnected platform */}
                {!integrations.github.connected && integrations.leetcode.connected && (
                  <div className="card-surface p-8 flex flex-col items-center justify-center text-center">
                    <Github className="w-16 h-16 text-green-600 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Connect GitHub</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Track your GitHub contributions and repository activity
                    </p>
                    <Button onClick={handleGitHubConnect} className="gap-2" disabled={integrationLoading === 'github'}>
                      <Github className="w-4 h-4" />
                      Connect GitHub
                    </Button>
                  </div>
                )}

                {!integrations.leetcode.connected && integrations.github.connected && (
                  <div className="card-surface p-8 flex flex-col items-center justify-center text-center">
                    <Code className="w-16 h-16 text-amber-600 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Connect LeetCode</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Track your problem-solving progress and submission streak
                    </p>
                    <Button
                      onClick={() => {
                        const username = prompt('Enter your LeetCode username:');
                        if (username) {
                          setLeetcodeUsername(username);
                          setTimeout(() => handleLeetCodeConnect(), 100);
                        }
                      }}
                      variant="outline"
                      className="gap-2"
                      disabled={integrationLoading === 'leetcode'}
                    >
                      <Code className="w-4 h-4" />
                      Connect LeetCode
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              /* No platforms connected - Show connection prompts */
              <div className="card-surface p-8 text-center">
                <div className="max-w-2xl mx-auto">
                  <div className="flex items-center justify-center gap-4 mb-4">
                    <Github className="w-16 h-16 text-green-600" />
                    <Code className="w-16 h-16 text-amber-600" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Connect Your Coding Platforms</h3>
                  <p className="text-muted-foreground mb-6">
                    Track your coding consistency with GitHub and LeetCode integration. 
                    See your contribution calendars, maintain streaks, and showcase your progress!
                  </p>
                  <div className="flex gap-4 justify-center flex-wrap">
                    <Button onClick={handleGitHubConnect} className="gap-2" disabled={integrationLoading === 'github'}>
                      <Github className="w-4 h-4" />
                      Connect GitHub
                    </Button>
                    <Button
                      onClick={() => {
                        const username = prompt('Enter your LeetCode username:');
                        if (username) {
                          setLeetcodeUsername(username);
                          setTimeout(() => handleLeetCodeConnect(), 100);
                        }
                      }}
                      variant="outline"
                      className="gap-2"
                      disabled={integrationLoading === 'leetcode'}
                    >
                      <Code className="w-4 h-4" />
                      Connect LeetCode
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Skill Distribution Mini Cards - HIDDEN: Redundant with main metrics */}
        {showSkillDistribution && (
          <div className="grid grid-cols-3 gap-4">
            <div className="card-surface p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-ready/15 flex items-center justify-center">
                <Zap className="w-5 h-5 text-ready" />
              </div>
              <div>
                <p className="text-2xl font-bold text-ready">{strongSkills}</p>
                <p className="text-xs text-muted-foreground">Strong Skills</p>
              </div>
            </div>
            <div className="card-surface p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-caution/15 flex items-center justify-center">
                <Activity className="w-5 h-5 text-caution" />
              </div>
              <div>
                <p className="text-2xl font-bold text-caution">{developingSkills}</p>
                <p className="text-xs text-muted-foreground">Developing</p>
              </div>
            </div>
            <div className="card-surface p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning/15 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold text-warning">{weakSkills}</p>
                <p className="text-xs text-muted-foreground">Need Focus</p>
              </div>
            </div>
          </div>
        )}

        {/* AI Insight Section - HIDDEN: Generic messages, not actionable */}
        {showAIInsight && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">AI Insight</h2>
            </div>
            <AIInsight
              observation={insight.observation}
              impact={insight.impact}
              advice={insight.advice}
            />
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Simulation Card - HIDDEN: Better suited for Placement Prep */}
          {showSimulationCard && (
            <div className="metric-card glow-primary">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                    <FlaskConical className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mt-4">
                    Simulate Internship Readiness
                  </h3>
                  <p className="text-muted-foreground text-sm max-w-sm">
                    Predict how you'd perform in a real internship before you apply. 
                    Get insights on likely success and failure areas.
                  </p>
                  {latestSimulation && (
                    <div className="flex items-center gap-2 mt-2 p-2 rounded-lg bg-muted/50">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        Last simulation: {latestSimulation.prediction?.successRate || 0}% success rate
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <Link to="/simulations">
                <Button className="mt-6 bg-primary hover:bg-primary/90">
                  {latestSimulation ? 'Run New Simulation' : 'Start Simulation'}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          )}

          {/* Next from Your Roadmap */}
          <div className={cn("metric-card", !showSimulationCard && "lg:col-span-2")}>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mt-4">
                  Next from Your Roadmap
                </h3>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Your upcoming learning tasks based on your personalized roadmap.
                </p>
              </div>
              <Link to="/roadmap">
                <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10">
                  View Full Roadmap
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            
            {/* Next 3 Roadmap Tasks */}
            <div className="mt-6 space-y-3">
              {roadmap && roadmap.weeks && roadmap.weeks.length > 0 ? (
                (() => {
                  // Find current week (first week with incomplete tasks)
                  const currentWeek = roadmap.weeks.find(w => w.progress < 100) || roadmap.weeks[0];
                  const incompleteTasks = currentWeek.tasks.filter(t => !t.completed).slice(0, 3);
                  
                  return incompleteTasks.length > 0 ? (
                    incompleteTasks.map((task) => (
                      <div key={task._id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                        <div className="mt-0.5">
                          <Circle className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-medium text-foreground truncate">{task.title}</span>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">{task.duration}</span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1">{task.reason}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={cn(
                              "text-xs font-medium px-2 py-0.5 rounded-full",
                              task.type === 'mandatory' && "bg-primary/15 text-primary",
                              task.type === 'optional' && "bg-muted text-muted-foreground"
                            )}>
                              {task.type}
                            </span>
                            <span className="text-xs text-muted-foreground">Week {currentWeek.number}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-ready/10">
                      <CheckCircle className="w-5 h-5 text-ready" />
                      <div>
                        <p className="text-sm font-medium text-foreground">All caught up!</p>
                        <p className="text-xs text-muted-foreground">You've completed all tasks for this week.</p>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30">
                  <AlertCircle className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">No roadmap yet</p>
                    <p className="text-xs text-muted-foreground">Complete onboarding to generate your personalized roadmap.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity - HIDDEN: Shows fake impact numbers */}
        {showRecentActivity && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
              {activities.length > 5 && (
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/skill-twin">View All</Link>
                </Button>
              )}
            </div>
            {recentActivities.length > 0 ? (
              <div className="card-surface divide-y divide-border">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Activity className="w-4 h-4 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">{activity.action}</p>
                        <p className="text-xs text-muted-foreground">{activity.time}</p>
                      </div>
                    </div>
                    <span className="text-xs text-primary font-medium">{activity.impact}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card-surface p-8 text-center">
                <Activity className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No activity yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Start practicing skills to see your activity history
                </p>
                <Button asChild>
                  <Link to="/skill-twin">
                    Start Practicing
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Roadmap Teaser - HIDDEN: Just a link, accessible from sidebar */}
        {showRoadmapTeaser && (
          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Target className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Personalized Roadmap</h3>
                  <p className="text-sm text-muted-foreground">
                    {weakestSkill 
                      ? `Focus on ${weakestSkill.name} to boost your readiness score`
                      : 'Track your progress with a customized learning path'}
                  </p>
                </div>
              </div>
              <Link to="/roadmap">
                <Button variant="outline">
                  View Roadmap
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Overview;
