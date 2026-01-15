import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { AIInsight } from "@/components/shared/AIInsight";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { Button } from "@/components/ui/button";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { FlaskConical, Play, AlertTriangle, CheckCircle, Clock, Brain, RefreshCw, Loader2, TrendingUp, Target, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

interface SimulationResult {
  successProbability: number;
  riskLevel: "low" | "medium" | "high";
  confidenceUnderPressure: number;
  failureAreas: Array<{
    area: string;
    probability: number;
    reason: string;
  }>;
  strengths: Array<{
    area: string;
    confidence: number;
  }>;
  recommendations: Array<{
    title: string;
    description: string;
  }>;
}

const Simulations = () => {
  const { 
    skills, 
    readinessScore, 
    riskLevel,
    runSimulation,
    latestSimulation,
    getWeakestSkill,
    getStrongestSkill,
    isLoading
  } = useSkillTwin();

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  const weakestSkill = getWeakestSkill();
  const strongestSkill = getStrongestSkill();

  // Generate simulation result based on actual skill data
  const generateSimulationResult = (): SimulationResult => {
    const avgMastery = skills.reduce((acc, s) => acc + s.mastery, 0) / skills.length;
    const avgConfidence = skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length;
    const avgStability = skills.reduce((acc, s) => acc + s.stability, 0) / skills.length;

    // Calculate success probability based on weighted metrics
    const successProbability = Math.round((avgMastery * 0.4) + (avgConfidence * 0.35) + (avgStability * 0.25));

    // Determine risk level
    let calculatedRisk: "low" | "medium" | "high" = "medium";
    if (successProbability >= 75) calculatedRisk = "low";
    else if (successProbability < 55) calculatedRisk = "high";

    // Find weak skills for failure areas
    const weakSkills = skills
      .filter(s => s.status === 'weak' || s.status === 'developing')
      .sort((a, b) => a.mastery - b.mastery)
      .slice(0, 3);

    const failureAreas = weakSkills.map(skill => {
      const failureProbability = Math.round(100 - ((skill.mastery + skill.confidence) / 2));
      return {
        area: `${skill.name} Interview Questions`,
        probability: Math.min(failureProbability, 85),
        reason: skill.status === 'weak' 
          ? `Low mastery (${skill.mastery}%) combined with limited practice`
          : `Developing skill at ${skill.mastery}% - needs more confidence building`
      };
    });

    // Add time pressure if confidence is low
    if (avgConfidence < 65) {
      failureAreas.push({
        area: "Timed Coding Challenges",
        probability: Math.round(65 - avgConfidence + 30),
        reason: `Confidence drops ${Math.round(65 - avgConfidence)}% under time pressure`
      });
    }

    // Find strong skills for strengths
    const strongSkills = skills
      .filter(s => s.status === 'strong')
      .sort((a, b) => b.mastery - a.mastery)
      .slice(0, 3);

    const strengths = strongSkills.map(skill => ({
      area: skill.name,
      confidence: Math.round((skill.mastery + skill.confidence + skill.stability) / 3)
    }));

    // Generate recommendations
    const recommendations = [];
    
    if (weakestSkill && weakestSkill.mastery < 50) {
      recommendations.push({
        title: `Focus on ${weakestSkill.name} for 1-2 weeks`,
        description: `This could improve your success probability by ~${Math.round((50 - weakestSkill.mastery) * 0.3)}%`
      });
    }

    if (avgConfidence < 65) {
      recommendations.push({
        title: "Do 3-5 timed coding sessions",
        description: `This could improve confidence under pressure by ~${Math.round((65 - avgConfidence) * 0.5)}%`
      });
    }

    recommendations.push({
      title: "Re-run simulation after practice",
      description: `Track improvement: current ${successProbability}% → target ${Math.min(successProbability + 15, 90)}%`
    });

    return {
      successProbability,
      riskLevel: calculatedRisk,
      confidenceUnderPressure: Math.round(avgConfidence * 0.85),
      failureAreas: failureAreas.slice(0, 3),
      strengths,
      recommendations
    };
  };

  // Initialize with latest simulation or generate new one
  useEffect(() => {
    if (latestSimulation?.prediction) {
      // Use data from API
      const sim = latestSimulation.prediction;
      setResult({
        successProbability: sim.successRate || readinessScore,
        riskLevel: riskLevel,
        confidenceUnderPressure: sim.confidenceUnderPressure || Math.round(skills.reduce((acc, s) => acc + s.confidence, 0) / skills.length * 0.85),
        failureAreas: sim.failureAreas || [],
        strengths: sim.strengths || [],
        recommendations: sim.recommendations || []
      });
    }
  }, [latestSimulation]);

  const handleRunSimulation = async () => {
    setIsRunning(true);
    
    try {
      // Try to run simulation via API
      const apiResult = await runSimulation();
      
      if (apiResult?.prediction) {
        setResult({
          successProbability: apiResult.prediction.successRate,
          riskLevel: apiResult.prediction.riskLevel as "low" | "medium" | "high",
          confidenceUnderPressure: apiResult.prediction.confidenceUnderPressure,
          failureAreas: apiResult.prediction.failureAreas,
          strengths: apiResult.prediction.strengths,
          recommendations: apiResult.prediction.recommendations
        });
      } else {
        // Fallback to local generation
        await new Promise(resolve => setTimeout(resolve, 2000));
        setResult(generateSimulationResult());
      }
    } catch (error) {
      console.error('Failed to run simulation via API:', error);
      // Fallback to local generation
      await new Promise(resolve => setTimeout(resolve, 1500));
      setResult(generateSimulationResult());
    } finally {
      setIsRunning(false);
    }
  };

  // Generate dynamic AI insight
  const generateInsight = () => {
    if (!result) return null;
    
    const weakAreas = result.failureAreas.map(f => f.area.split(' ')[0]).join(' and ');
    const strongAreas = result.strengths.map(s => s.area).slice(0, 2).join(' and ');
    
    return {
      observation: `Your simulation shows ${result.successProbability >= 70 ? 'strong' : 'developing'} fundamentals${result.failureAreas.length > 0 ? ` but reveals vulnerability in ${weakAreas}` : ''}.`,
      impact: result.successProbability < 70 
        ? "Interviews often weight these areas heavily, affecting overall success probability."
        : "Your strong foundation in " + strongAreas + " provides a solid base for interviews.",
      advice: result.failureAreas.length > 0
        ? `Focus on ${result.failureAreas[0].area.split(' ')[0]} practice for 1-2 weeks before applying.`
        : "Continue maintaining your skills and consider applying to positions soon!"
    };
  };

  const insight = generateInsight();

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
              <FlaskConical className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Simulation Mode</h1>
              <p className="text-muted-foreground">
                Predict your internship performance before you apply.
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="bg-secondary/50 border border-border rounded-xl p-4">
          <p className="text-sm text-muted-foreground">
            <span className="text-foreground font-medium">Ethical AI Notice:</span> These predictions are based on your learning patterns and are meant to guide improvement, not discourage applications. Real outcomes depend on many factors beyond skill metrics.
          </p>
        </div>

        {/* Live Interview Simulator - NEW */}
        <Link to="/simulations/interview" className="block">
          <div className="card-surface p-6 border-2 border-primary/50 bg-gradient-to-r from-primary/10 to-purple-500/10 hover:from-primary/20 hover:to-purple-500/20 transition-all cursor-pointer">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center">
                  <MessageCircle className="w-7 h-7 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground">🎯 AI Interview Simulator</h3>
                    <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs font-semibold rounded-full">NEW</span>
                  </div>
                  <p className="text-muted-foreground mt-1">
                    Practice with an AI that actually interviews you - with follow-up questions, real-time feedback, and company-specific scenarios
                  </p>
                </div>
              </div>
              <div className="hidden md:flex items-center gap-2 text-primary">
                <span className="font-semibold">Start Interview</span>
                <Play className="w-5 h-5" />
              </div>
            </div>
          </div>
        </Link>

        {/* Simulation Control */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-foreground">Internship Readiness Simulation</h3>
              <p className="text-sm text-muted-foreground">
                Simulates a typical software engineering internship interview process using your {skills.length} tracked skills
              </p>
            </div>
            <Button 
              onClick={handleRunSimulation} 
              disabled={isRunning}
              className="bg-primary hover:bg-primary/90"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  {result ? 'Re-run Simulation' : 'Run Simulation'}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Results */}
        {result && !isRunning && (
          <div className="space-y-6 animate-fade-in">
            {/* Main Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="metric-card text-center">
                <p className="text-sm text-muted-foreground mb-2">Success Probability</p>
                <p className={cn(
                  "text-4xl font-bold",
                  result.successProbability >= 70 ? "text-ready" : 
                  result.successProbability >= 50 ? "text-caution" : "text-warning"
                )}>
                  {result.successProbability}%
                </p>
                <div className="mt-4">
                  <ProgressBar 
                    value={result.successProbability} 
                    variant={result.successProbability >= 70 ? "ready" : result.successProbability >= 50 ? "caution" : "warning"}
                    size="lg"
                  />
                </div>
              </div>

              <div className="metric-card text-center">
                <p className="text-sm text-muted-foreground mb-2">Risk Level</p>
                <div className="flex justify-center mt-2">
                  <RiskBadge level={result.riskLevel} />
                </div>
                <p className="text-sm text-muted-foreground mt-4">
                  Based on {skills.filter(s => s.status === 'weak').length} weak skill{skills.filter(s => s.status === 'weak').length !== 1 ? 's' : ''}
                </p>
              </div>

              <div className="metric-card text-center">
                <p className="text-sm text-muted-foreground mb-2">Confidence Under Pressure</p>
                <p className={cn(
                  "text-4xl font-bold",
                  result.confidenceUnderPressure >= 70 ? "text-ready" : 
                  result.confidenceUnderPressure >= 50 ? "text-caution" : "text-warning"
                )}>
                  {result.confidenceUnderPressure}%
                </p>
                <div className="mt-4">
                  <ProgressBar 
                    value={result.confidenceUnderPressure} 
                    variant={result.confidenceUnderPressure >= 70 ? "ready" : result.confidenceUnderPressure >= 50 ? "caution" : "warning"}
                    size="lg"
                  />
                </div>
              </div>
            </div>

            {/* AI Insight */}
            {insight && (
              <AIInsight
                observation={insight.observation}
                impact={insight.impact}
                advice={insight.advice}
              />
            )}

            {/* Failure Areas */}
            {result.failureAreas.length > 0 && (
              <div className="card-surface p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-caution" />
                  <h3 className="text-lg font-semibold text-foreground">Likely Failure Areas</h3>
                </div>
                
                <div className="space-y-4">
                  {result.failureAreas.map((area, index) => (
                    <div key={index} className="bg-warning/5 border border-warning/20 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-foreground">{area.area}</h4>
                        <span className="text-warning font-semibold">{area.probability}% failure risk</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{area.reason}</p>
                      <div className="mt-3">
                        <ProgressBar value={area.probability} variant="warning" size="sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Strengths */}
            {result.strengths.length > 0 && (
              <div className="card-surface p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-ready" />
                  <h3 className="text-lg font-semibold text-foreground">Your Strengths</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {result.strengths.map((strength, index) => (
                    <div key={index} className="bg-ready/5 border border-ready/20 rounded-xl p-4">
                      <h4 className="font-medium text-foreground mb-2">{strength.area}</h4>
                      <div className="flex items-center gap-2">
                        <ProgressBar value={strength.confidence} variant="ready" size="sm" />
                        <span className="text-ready font-semibold text-sm">{strength.confidence}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">Recommendations</h3>
              </div>
              
              <div className="space-y-3">
                {result.recommendations.map((rec, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <Target className="w-4 h-4 text-primary mt-1" />
                    <div>
                      <p className="font-medium text-foreground">{rec.title}</p>
                      <p className="text-sm text-muted-foreground">{rec.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-4 border-t border-border">
                <Button asChild>
                  <Link to="/roadmap">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    View Roadmap
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/skill-twin">
                    <Brain className="w-4 h-4 mr-2" />
                    Practice Skills
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* No Result State */}
        {!result && !isRunning && (
          <div className="card-surface p-12 text-center">
            <FlaskConical className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">Ready to Test Your Readiness?</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Run a simulation to see how you'd perform in a real internship interview based on your {skills.length} tracked skills.
            </p>
            <Button onClick={handleRunSimulation} size="lg">
              <Play className="w-5 h-5 mr-2" />
              Start Simulation
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Simulations;
