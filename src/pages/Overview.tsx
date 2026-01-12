import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/shared/MetricCard";
import { AIInsight } from "@/components/shared/AIInsight";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Button } from "@/components/ui/button";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { useAuth } from "@/context/AuthContext";
import { 
  Target, 
  TrendingUp, 
  Brain, 
  FlaskConical,
  ArrowRight,
  Sparkles,
  Loader2,
  RefreshCw,
  Activity,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

const Overview = () => {
  const { user } = useAuth();
  const { 
    skills, 
    readinessScore, 
    riskLevel, 
    totalLearningHours,
    activities,
    isLoading,
    isConnected,
    refreshAll,
    getWeakestSkill,
    getStrongestSkill,
    latestSimulation
  } = useSkillTwin();

  // Get user's first name
  const firstName = user?.name?.split(' ')[0] || 'there';

  // Calculate dynamic metrics
  const skillsTracked = skills.length;
  const strongSkills = skills.filter(s => s.status === 'strong').length;
  const developingSkills = skills.filter(s => s.status === 'developing').length;
  const weakSkills = skills.filter(s => s.status === 'weak').length;
  
  // Get top 2 skills for preview
  const topSkills = [...skills]
    .sort((a, b) => (b.mastery + b.confidence) / 2 - (a.mastery + a.confidence) / 2)
    .slice(0, 2);
  
  // Generate dynamic AI insight based on actual data
  const weakestSkill = getWeakestSkill();
  const strongestSkill = getStrongestSkill();
  
  const generateDynamicInsight = () => {
    if (!weakestSkill || !strongestSkill || skills.length === 0) {
      return {
        observation: "I'm still analyzing your skill patterns. Practice more to get personalized insights!",
        impact: "More practice data helps me give you better recommendations.",
        advice: "Start with any skill and I'll track your progress."
      };
    }

    const avgConfidence = skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length;
    const avgRetention = skills.reduce((acc, s) => acc + s.retention, 0) / skills.length;
    
    // Different insights based on patterns
    if (avgConfidence < 60) {
      const riskIncrease = Math.round((60 - avgConfidence) * 0.2);
      return {
        observation: `You perform well in concept understanding, but hesitation under time pressure increases failure risk by ~${riskIncrease}%.`,
        impact: "This pattern is common in technical interviews and timed assessments.",
        advice: "Focus on timed practice for the next 2 days to build confidence under pressure."
      };
    }
    
    if (avgRetention < 65) {
      return {
        observation: `Your ${weakestSkill.name} retention is at ${weakestSkill.retention}%, which may cause knowledge decay over time.`,
        impact: "Skills not practiced regularly tend to decline, affecting overall readiness.",
        advice: `Schedule spaced repetition for ${weakestSkill.name} to maintain long-term retention.`
      };
    }
    
    if (weakSkills > 0) {
      return {
        observation: `You have ${weakSkills} skill${weakSkills > 1 ? 's' : ''} that need${weakSkills === 1 ? 's' : ''} attention. ${weakestSkill.name} is your weakest at ${weakestSkill.mastery}% mastery.`,
        impact: "Weak skills can be blockers in interviews and real-world applications.",
        advice: `Dedicate 30 minutes daily to ${weakestSkill.name} practice this week.`
      };
    }
    
    return {
      observation: `Great progress! Your ${strongestSkill.name} skills are excellent at ${strongestSkill.mastery}% mastery.`,
      impact: "Strong foundational skills improve learning speed for related topics.",
      advice: "Consider exploring advanced topics or mentoring others to solidify your knowledge."
    };
  };

  const insight = generateDynamicInsight();

  // Format activities for display
  const recentActivities = activities.slice(0, 5).map(activity => ({
    action: activity.action,
    time: activity.timestamp ? formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true }) : 'Recently',
    impact: activity.details || 'Activity logged'
  }));

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Welcome back, {firstName}</h1>
            <p className="text-muted-foreground">
              Your skill intelligence dashboard — understand your readiness, not just your progress.
            </p>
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
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Synced</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>Offline</span>
                </>
              )}
            </div>
            {/* Refresh Button */}
            <Button 
              variant="outline" 
              size="icon"
              onClick={refreshAll}
              disabled={isLoading}
            >
              <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Main Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Readiness Score"
            value={`${readinessScore}%`}
            subtitle={readinessScore >= 75 ? "Job ready!" : readinessScore >= 60 ? "Getting there" : "Keep practicing"}
            icon={Target}
          >
            <ProgressBar 
              value={readinessScore} 
              variant={readinessScore >= 70 ? "ready" : readinessScore >= 50 ? "caution" : "warning"}
              size="lg"
            />
          </MetricCard>

          <MetricCard
            title="Risk Level"
            value=""
            icon={TrendingUp}
          >
            <div className="flex items-center gap-3 -mt-6">
              <RiskBadge level={riskLevel} />
              <span className="text-sm text-muted-foreground">for applications</span>
            </div>
          </MetricCard>

          <MetricCard
            title="Skills Tracked"
            value={skillsTracked}
            subtitle={`${strongSkills} strong, ${developingSkills} developing`}
            icon={Brain}
          />

          <MetricCard
            title="Learning Hours"
            value={totalLearningHours}
            subtitle="This month"
            icon={Sparkles}
          />
        </div>

        {/* Skill Distribution Mini Cards */}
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

        {/* AI Insight Section */}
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

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Simulation Card */}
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

          {/* Skill Twin Preview */}
          <div className="metric-card">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-xl bg-ready/15 flex items-center justify-center">
                  <Brain className="w-6 h-6 text-ready" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mt-4">
                  Your Skill Twin
                </h3>
                <p className="text-muted-foreground text-sm max-w-sm">
                  A digital replica of your skills that evolves over time. 
                  See mastery, stability, confidence, and retention.
                </p>
              </div>
            </div>
            
            {/* Dynamic skill preview */}
            <div className="mt-6 space-y-3">
              {topSkills.length > 0 ? (
                topSkills.map((skill) => (
                  <div key={skill._id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{skill.name}</span>
                      <span className={cn(
                        "font-medium capitalize",
                        skill.status === 'strong' && "text-ready",
                        skill.status === 'developing' && "text-caution",
                        skill.status === 'weak' && "text-warning"
                      )}>
                        {skill.status}
                      </span>
                    </div>
                    <ProgressBar 
                      value={skill.mastery} 
                      variant={skill.status === 'strong' ? 'ready' : skill.status === 'developing' ? 'caution' : 'warning'} 
                      size="sm" 
                    />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No skills tracked yet. Start practicing!</p>
              )}
            </div>

            <Link to="/skill-twin">
              <Button variant="outline" className="mt-6">
                View Full Twin
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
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

        {/* Roadmap Teaser */}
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
      </div>
    </MainLayout>
  );
};

export default Overview;
