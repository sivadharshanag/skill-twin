import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup'; // Configure Monaco
import { Button } from '../components/ui/button';
import {
  Play,
  Pause,
  Square,
  Clock,
  Zap,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Timer,
  Activity
} from 'lucide-react';
import {
  startPressureSession,
  recordKeystroke,
  submitSolution,
  getPressureSession,
  type PressureSession,
  type PressureAnalysis
} from '../lib/pressureApi';
import { useToast } from '../hooks/use-toast';

// Sample problems with different difficulties
const SAMPLE_PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'easy' as const,
    timeLimit: 900, // 15 minutes
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers that add up to target.',
    starterCode: `function twoSum(nums, target) {
  // Your code here
  
}`
  },
  {
    id: 'reverse-linked-list',
    title: 'Reverse Linked List',
    difficulty: 'medium' as const,
    timeLimit: 1800, // 30 minutes
    description: 'Given the head of a singly linked list, reverse the list and return the reversed list.',
    starterCode: `function reverseList(head) {
  // Your code here
  
}`
  },
  {
    id: 'median-sorted-arrays',
    title: 'Median of Two Sorted Arrays',
    difficulty: 'hard' as const,
    timeLimit: 2700, // 45 minutes
    description: 'Given two sorted arrays nums1 and nums2, return the median of the two sorted arrays.',
    starterCode: `function findMedianSortedArrays(nums1, nums2) {
  // Your code here
  
}`
  }
];

export default function PressureEmulator() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const editorRef = useRef<any>(null);
  
  // Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [selectedProblem, setSelectedProblem] = useState(SAMPLE_PROBLEMS[0]);
  const [code, setCode] = useState(selectedProblem.starterCode);
  const [isActive, setIsActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(selectedProblem.timeLimit);
  const [isCompleted, setIsCompleted] = useState(false);
  
  // Real-time metrics
  const [typingSpeed, setTypingSpeed] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [lastKeystrokeTime, setLastKeystrokeTime] = useState<number | null>(null);
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  
  // Analysis results
  const [analysis, setAnalysis] = useState<PressureAnalysis | null>(null);
  const [sessionData, setSessionData] = useState<PressureSession | null>(null);
  
  // Countdown timer
  useEffect(() => {
    if (!isActive || isCompleted) return;
    
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [isActive, isCompleted]);
  
  // Pause detection
  useEffect(() => {
    if (!isActive || isCompleted) return;
    
    const checkPause = setInterval(() => {
      if (lastKeystrokeTime && Date.now() - lastKeystrokeTime > 5000) {
        if (!pauseStartTime) {
          setPauseStartTime(Date.now());
          setPauseCount(prev => prev + 1);
        }
      }
    }, 1000);
    
    return () => clearInterval(checkPause);
  }, [lastKeystrokeTime, pauseStartTime, isActive, isCompleted]);
  
  const handleStartSession = async () => {
    try {
      const { sessionId: newSessionId, timeRemaining: serverTime } = await startPressureSession(
        selectedProblem.id,
        selectedProblem.title,
        selectedProblem.difficulty,
        selectedProblem.timeLimit
      );
      
      setSessionId(newSessionId);
      setIsActive(true);
      setTimeRemaining(serverTime);
      setCode(selectedProblem.starterCode);
      setAnalysis(null);
      setTypingSpeed(0);
      setPauseCount(0);
      
      toast({
        title: '⏱️ Session Started',
        description: `You have ${Math.floor(selectedProblem.timeLimit / 60)} minutes. Good luck!`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to start session',
        variant: 'destructive'
      });
    }
  };
  
  const handleEditorChange = (value: string | undefined) => {
    if (!value || !sessionId || !isActive) return;
    
    setCode(value);
    
    // Track typing metrics
    const now = Date.now();
    if (lastKeystrokeTime) {
      const timeDiff = (now - lastKeystrokeTime) / 1000 / 60; // minutes
      if (timeDiff > 0 && timeDiff < 0.1) { // within 6 seconds
        const charsDiff = Math.abs(value.length - code.length);
        const speed = charsDiff / timeDiff;
        setTypingSpeed(Math.round(speed));
      }
    }
    
    setLastKeystrokeTime(now);
    
    // Reset pause timer if typing resumed
    if (pauseStartTime) {
      setPauseStartTime(null);
    }
  };
  
  const handleSubmit = async () => {
    if (!sessionId || !code) return;
    
    try {
      setIsActive(false);
      setIsCompleted(true);
      
      const { analysis: resultAnalysis } = await submitSolution(sessionId, code);
      setAnalysis(resultAnalysis);
      
      // Fetch full session data for insights
      setTimeout(async () => {
        const fullSession = await getPressureSession(sessionId);
        setSessionData(fullSession);
      }, 2000);
      
      toast({
        title: '✅ Solution Submitted',
        description: 'Analysis complete! Check your stress metrics below.',
        variant: 'default'
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to submit',
        variant: 'destructive'
      });
    }
  };
  
  const handleTimeout = async () => {
    setIsActive(false);
    setIsCompleted(true);
    
    toast({
      title: '⏰ Time\'s Up!',
      description: 'Your session has ended. Submitting current code...',
      variant: 'destructive'
    });
    
    if (sessionId && code) {
      await handleSubmit();
    }
  };
  
  const handleReset = () => {
    setSessionId(null);
    setIsActive(false);
    setIsCompleted(false);
    setTimeRemaining(selectedProblem.timeLimit);
    setCode(selectedProblem.starterCode);
    setAnalysis(null);
    setSessionData(null);
    setTypingSpeed(0);
    setPauseCount(0);
    setLastKeystrokeTime(null);
    setPauseStartTime(null);
  };
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const getTimerColor = () => {
    const percentage = (timeRemaining / selectedProblem.timeLimit) * 100;
    if (percentage > 50) return 'text-green-600 dark:text-green-400';
    if (percentage > 25) return 'text-yellow-600 dark:text-yellow-400';
    if (percentage > 10) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400 animate-pulse';
  };
  
  const getStressLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'extreme': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">⚡ Pressure Emulator</h1>
          <p className="text-muted-foreground mt-1">
            Simulate interview time pressure and measure stress performance
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate('/cognitive')}>
          Back to Cognitive Lab
        </Button>
      </div>

      {/* Problem Selection */}
      {!isActive && !isCompleted && (
        <div className="grid gap-4 md:grid-cols-3">
          {SAMPLE_PROBLEMS.map(problem => (
            <div
              key={problem.id}
              onClick={() => {
                setSelectedProblem(problem);
                setCode(problem.starterCode);
                setTimeRemaining(problem.timeLimit);
              }}
              className={`p-6 border-2 rounded-lg cursor-pointer transition-all ${
                selectedProblem.id === problem.id
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg">{problem.title}</h3>
                <span
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    problem.difficulty === 'easy'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : problem.difficulty === 'medium'
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                  }`}
                >
                  {problem.difficulty.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-3">{problem.description}</p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>{Math.floor(problem.timeLimit / 60)} minutes</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Control Bar */}
      <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
        <div className="flex items-center gap-6">
          {/* Timer */}
          <div className="flex items-center gap-3">
            <Timer className={`h-6 w-6 ${getTimerColor()}`} />
            <span className={`text-3xl font-mono font-bold ${getTimerColor()}`}>
              {formatTime(timeRemaining)}
            </span>
          </div>
          
          {/* Real-time Metrics */}
          {isActive && (
            <>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-semibold">{typingSpeed} chars/min</span>
              </div>
              <div className="flex items-center gap-2">
                <Pause className="h-5 w-5 text-orange-600" />
                <span className="text-sm font-semibold">{pauseCount} pauses</span>
              </div>
            </>
          )}
        </div>
        
        {/* Action Buttons */}
        <div className="flex gap-3">
          {!isActive && !isCompleted && (
            <Button onClick={handleStartSession} className="gap-2">
              <Play className="h-4 w-4" />
              Start Session
            </Button>
          )}
          {isActive && (
            <>
              <Button onClick={handleSubmit} variant="default" className="gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Submit Solution
              </Button>
              <Button onClick={handleTimeout} variant="destructive" className="gap-2">
                <Square className="h-4 w-4" />
                End Session
              </Button>
            </>
          )}
          {isCompleted && (
            <Button onClick={handleReset} variant="outline" className="gap-2">
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Code Editor */}
      {(isActive || isCompleted) && (
        <div className="border rounded-lg overflow-hidden">
          <div className="bg-muted px-4 py-2 border-b">
            <h3 className="font-semibold">{selectedProblem.title}</h3>
            <p className="text-sm text-muted-foreground">{selectedProblem.description}</p>
          </div>
          <Editor
            height="400px"
            language="javascript"
            value={code}
            onChange={handleEditorChange}
            onMount={(editor) => (editorRef.current = editor)}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              readOnly: isCompleted
            }}
          />
        </div>
      )}

      {/* Analysis Results */}
      {analysis && (
        <>
          {/* Cognitive Stress Timeline (Heatmap) */}
          {analysis.stressTimeline && analysis.stressTimeline.length > 0 && (
            <div className="p-6 border rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-6 w-6 text-gray-700 dark:text-gray-300" />
                <h3 className="font-bold text-xl">Cognitive Stress Timeline</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Visualizes how decision quality degrades under time pressure. Higher intensity indicates cognitive load breakpoints.
              </p>
              
              {/* Heatmap Visualization */}
              <div className="space-y-3">
                {analysis.stressTimeline.map((point, i) => {
                  const getIntensityColor = (intensity: number) => {
                    if (intensity >= 75) return 'bg-red-600 dark:bg-red-500';
                    if (intensity >= 50) return 'bg-orange-500 dark:bg-orange-400';
                    if (intensity >= 25) return 'bg-yellow-500 dark:bg-yellow-400';
                    return 'bg-green-500 dark:bg-green-400';
                  };
                  
                  const formatTime = (seconds: number) => {
                    const mins = Math.floor(seconds / 60);
                    const secs = seconds % 60;
                    return `${mins}:${secs.toString().padStart(2, '0')}`;
                  };
                  
                  return (
                    <div key={i} className="group">
                      {/* Time markers every 2 minutes */}
                      {i % 4 === 0 && (
                        <div className="text-xs text-muted-foreground font-mono mb-1">
                          {formatTime(point.timeElapsed)}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-3">
                        {/* Stress intensity bar */}
                        <div className="flex-1 h-8 bg-gray-200 dark:bg-gray-800 rounded overflow-hidden relative">
                          <div
                            className={`h-full transition-all ${getIntensityColor(point.stressIntensity)}`}
                            style={{ width: `${point.stressIntensity}%` }}
                          />
                          <div className="absolute inset-0 flex items-center px-2">
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-100 mix-blend-difference">
                              {point.stressIntensity}%
                            </span>
                          </div>
                        </div>
                        
                        {/* Hover details */}
                        <div className="hidden group-hover:flex items-center gap-4 text-xs bg-white dark:bg-gray-900 border rounded px-3 py-2 shadow-lg absolute right-0 z-10">
                          <div>
                            <span className="text-muted-foreground">Backspace Rate:</span>
                            <span className="font-bold ml-1">{point.indicators.backspaceRate}%</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Pauses:</span>
                            <span className="font-bold ml-1">{point.indicators.pauseCount}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Speed:</span>
                            <span className="font-bold ml-1">{point.indicators.typingSpeed} cpm</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Legend */}
              <div className="mt-6 flex items-center gap-6 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-green-500"></div>
                  <span>Low Stress (0-25%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-yellow-500"></div>
                  <span>Moderate (25-50%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-orange-500"></div>
                  <span>High (50-75%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-600"></div>
                  <span>Extreme (75-100%)</span>
                </div>
              </div>
              
              {/* Key Insights */}
              <div className="mt-6 p-4 bg-white dark:bg-gray-950 border rounded-lg">
                <h4 className="font-semibold mb-2">Decision Quality Breakpoints</h4>
                <div className="space-y-2 text-sm">
                  {analysis.stressTimeline
                    .filter((p: any) => p.stressIntensity >= 75)
                    .map((p: any, i: number) => (
                      <div key={i} className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                        <span>
                          <span className="font-bold">
                            {Math.floor(p.timeElapsed / 60)}:{String(p.timeElapsed % 60).padStart(2, '0')}
                          </span>
                          {' - '}
                          {p.indicators.backspaceRate > 50 && 'High deletion rate, '}
                          {p.indicators.pauseCount > 3 && 'Multiple pauses, '}
                          {p.indicators.timePressure > 80 && 'Time pressure critical'}
                        </span>
                      </div>
                    ))}
                  {analysis.stressTimeline.every((p: any) => p.stressIntensity < 75) && (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>No extreme stress breakpoints detected - stable performance</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* Performance Degradation Chart */}
          {analysis.performanceDegradation && analysis.performanceDegradation.metrics && (
            <div className="p-6 border rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-6 w-6 text-blue-700 dark:text-blue-300" />
                <h3 className="font-bold text-xl">Performance Degradation Analysis</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Tracks how execution accuracy and decision quality degrade over time under cognitive load.
              </p>
              
              {/* Degradation Alert */}
              {analysis.performanceDegradation.degradationDetected && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border-2 border-red-300 dark:border-red-700 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                    <span className="font-bold text-red-900 dark:text-red-100">
                      Significant Performance Degradation Detected
                    </span>
                  </div>
                  <p className="text-sm text-red-800 dark:text-red-200 mt-2">
                    Your decision quality dropped by up to{' '}
                    <span className="font-bold">{analysis.performanceDegradation.maxDegradation}%</span>{' '}
                    from baseline during this session.
                  </p>
                </div>
              )}
              
              {/* Dual-axis Chart */}
              <div className="bg-white dark:bg-gray-950 border rounded-lg p-6">
                <div className="space-y-4">
                  {/* Chart Header */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-blue-600"></div>
                        <span>Execution Accuracy</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-purple-600"></div>
                        <span>Typing Speed</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-gray-400"></div>
                        <span>Baseline</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Chart Area */}
                  <div className="relative h-64 border-l-2 border-b-2 border-gray-300 dark:border-gray-700">
                    {/* Y-axis labels */}
                    <div className="absolute -left-8 top-0 text-xs text-muted-foreground">100%</div>
                    <div className="absolute -left-8 top-1/4 text-xs text-muted-foreground">75%</div>
                    <div className="absolute -left-8 top-1/2 text-xs text-muted-foreground">50%</div>
                    <div className="absolute -left-8 top-3/4 text-xs text-muted-foreground">25%</div>
                    <div className="absolute -left-8 bottom-0 text-xs text-muted-foreground">0%</div>
                    
                    {/* Baseline reference line */}
                    <div className="absolute top-0 left-0 right-0 border-t-2 border-dashed border-gray-400 dark:border-gray-600"></div>
                    
                    {/* Grid lines */}
                    {[0, 25, 50, 75].map(pct => (
                      <div
                        key={pct}
                        className="absolute left-0 right-0 border-t border-gray-200 dark:border-gray-800"
                        style={{ top: `${100 - pct}%` }}
                      />
                    ))}
                    
                    {/* Data points */}
                    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                      {/* Accuracy line */}
                      <polyline
                        points={analysis.performanceDegradation.metrics
                          .map((m: any, i: number) => {
                            const x = (i / (analysis.performanceDegradation.metrics.length - 1)) * 100;
                            const y = 100 - m.accuracy;
                            return `${x}%,${y}%`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="3"
                        className="drop-shadow-lg"
                      />
                      
                      {/* Speed line (normalized to 0-100) */}
                      <polyline
                        points={analysis.performanceDegradation.metrics
                          .map((m: any, i: number) => {
                            const x = (i / (analysis.performanceDegradation.metrics.length - 1)) * 100;
                            const maxSpeed = Math.max(...analysis.performanceDegradation.metrics.map((m: any) => m.speed));
                            const normalizedSpeed = maxSpeed > 0 ? (m.speed / maxSpeed) * 100 : 0;
                            const y = 100 - normalizedSpeed;
                            return `${x}%,${y}%`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke="#9333ea"
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        className="opacity-70"
                      />
                    </svg>
                  </div>
                  
                  {/* X-axis labels (time) */}
                  <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    {analysis.performanceDegradation.metrics
                      .filter((_, i: number) => i % Math.ceil(analysis.performanceDegradation.metrics.length / 6) === 0)
                      .map((m: any) => (
                        <span key={m.interval}>Min {m.minute}</span>
                      ))}
                  </div>
                </div>
              </div>
              
              {/* Key Metrics */}
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="p-4 bg-white dark:bg-gray-950 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Baseline Accuracy</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {analysis.performanceDegradation.baseline?.accuracy || 100}%
                  </div>
                </div>
                <div className="p-4 bg-white dark:bg-gray-950 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Peak Degradation</div>
                  <div className="text-2xl font-bold text-red-600">
                    -{analysis.performanceDegradation.maxDegradation || 0}%
                  </div>
                </div>
              </div>
              
              {/* Interpretation */}
              <div className="mt-6 p-4 bg-white dark:bg-gray-950 border rounded-lg">
                <h4 className="font-semibold mb-2">Cognitive Load Impact</h4>
                <p className="text-sm text-muted-foreground">
                  {analysis.performanceDegradation.degradationDetected ? (
                    <>
                      Performance degradation indicates that time pressure affected your decision-making quality. 
                      This pattern suggests potential challenges in high-pressure interview scenarios.
                    </>
                  ) : (
                    <>
                      Minimal performance degradation detected. You maintained consistent execution accuracy 
                      throughout the session, demonstrating strong stress resilience.
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
          
          {/* Analysis Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Pressure Score */}
          <div className="p-6 border rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Pressure Score</h3>
              <AlertTriangle className="h-6 w-6 text-purple-600" />
            </div>
            <div className="text-4xl font-bold text-purple-900 dark:text-purple-100">
              {analysis.pressureScore}/100
            </div>
            <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-semibold ${getStressLevelColor(analysis.stressLevel)}`}>
              {analysis.stressLevel.toUpperCase()} STRESS
            </span>
          </div>
          
          {/* Performance Metrics */}
          <div className="p-6 border rounded-lg">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-6 w-6 text-blue-600" />
              <h3 className="font-bold text-lg">Performance</h3>
            </div>
            <div className="space-y-3">
              <div>
                <div className="text-sm text-muted-foreground">Typing Speed</div>
                <div className="text-xl font-bold">{analysis.performanceMetrics.averageTypingSpeed} chars/min</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Productivity</div>
                <div className="text-xl font-bold">{analysis.performanceMetrics.productivityRate}%</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Total Pauses</div>
                <div className="text-xl font-bold">{analysis.performanceMetrics.totalPauses}</div>
              </div>
            </div>
          </div>
          
          {/* Panic Moments */}
          <div className="p-6 border rounded-lg">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600" />
              <h3 className="font-bold text-lg">Decision Quality Breakpoints</h3>
            </div>
            {analysis.panicMoments.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-semibold">None detected!</span>
              </div>
            ) : (
              <div className="space-y-2">
                {analysis.panicMoments.slice(0, 3).map((moment, i) => (
                  <div key={i} className="p-3 bg-red-50 dark:bg-red-950/30 rounded border border-red-200 dark:border-red-800">
                    <div className="text-xs font-semibold text-red-800 dark:text-red-200">{moment.severity.toUpperCase()}</div>
                    <div className="text-sm mt-1">{moment.reason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        </>
      )}

      {/* AI Insights */}
      {sessionData?.insights && (
        <div className="p-6 border rounded-lg space-y-4">
          <h3 className="font-bold text-xl">🤖 AI Analysis</h3>
          <p className="text-muted-foreground">{sessionData.insights.aiAnalysis}</p>
          
          <div className="grid md:grid-cols-2 gap-6 mt-4">
            {sessionData.insights.strengthsUnderPressure.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-600 dark:text-green-400 mb-2">✅ Strengths</h4>
                <ul className="space-y-1">
                  {sessionData.insights.strengthsUnderPressure.map((strength, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {sessionData.insights.weaknessesUnderPressure.length > 0 && (
              <div>
                <h4 className="font-semibold text-red-600 dark:text-red-400 mb-2">⚠️ Areas to Improve</h4>
                <ul className="space-y-1">
                  {sessionData.insights.weaknessesUnderPressure.map((weakness, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                      <span>{weakness}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          {analysis?.recommendations && analysis.recommendations.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
              <h4 className="font-semibold mb-2">💡 Recommendations</h4>
              <ul className="space-y-1">
                {analysis.recommendations.map((rec, i) => (
                  <li key={i} className="text-sm">• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
