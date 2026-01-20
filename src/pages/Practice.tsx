import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { practiceApi, roadmapApi, skillQuizApi, regulationApi, SkillQuizResult } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { ProgressBar } from '../components/shared/ProgressBar';
import { SkillQuiz } from '../components/shared/SkillQuiz';
import { RegulationLockModal } from '../components/shared/RegulationLockModal';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup'; // Configure Monaco
import {
  Play,
  Clock,
  CheckCircle,
  XCircle,
  Lightbulb,
  ArrowRight,
  Trophy,
  Flame,
  Target,
  Sparkles,
  RefreshCw,
  Code,
  HelpCircle,
  ChevronRight,
  Award,
} from 'lucide-react';
import { cn } from '../lib/utils';

type ChallengeMode = 'coding' | 'quiz';
type SessionState = 'idle' | 'loading' | 'active' | 'submitting' | 'result' | 'complete';

interface Challenge {
  type: ChallengeMode;
  title?: string;
  description?: string;
  question?: string;
  options?: string[];
  correctIndex?: number;
  starterCode?: string;
  testCases?: Array<{ input: string; expectedOutput: string }>;
  hints?: string[];
  explanation?: string;
  solutionApproach?: string;
}

interface SessionResult {
  correct: boolean;
  score: number;
  feedback: string;
  hints: string[];
  explanation: string;
}

interface FinalResult {
  skill: {
    name: string;
    mastery: number;
    confidence: number;
    retention: number;
    stability: number;
    status: string;
  };
  improvements: {
    mastery: number;
    confidence: number;
    retention: number;
    stability: number;
  };
  performance: {
    score: number;
    correct: number;
    total: number;
    duration: number;
  };
  aiFeedback: {
    summary: string;
    strengths: string[];
    improvements: string[];
    motivation: string;
    nextSteps: string;
  };
}

const Practice = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const skillName = searchParams.get('skill') || '';
  const mode = (searchParams.get('mode') || 'quiz') as ChallengeMode; // Default to quiz mode
  const targetDuration = parseInt(searchParams.get('duration') || '30');
  const taskId = searchParams.get('taskId') || '';
  const weekNumber = searchParams.get('weekNumber') || '';
  
  // Additional params for course-related quizzes
  const courseId = searchParams.get('courseId') || '';
  const courseName = searchParams.get('courseName') || '';
  const weekTopic = searchParams.get('weekTopic') || '';
  
  // Handler for quiz completion - marks roadmap task as done
  const handleQuizComplete = async (result: SkillQuizResult) => {
    // Mark roadmap task as complete if taskId and weekNumber are provided
    if (taskId && weekNumber && user?._id && result.passed) {
      try {
        await roadmapApi.completeTask(user._id, parseInt(weekNumber), taskId);
        console.log('Roadmap task marked as complete after quiz');
      } catch (taskError) {
        console.error('Failed to mark roadmap task as complete:', taskError);
      }
    }
  };
  
  // If mode is quiz, render the new SkillQuiz component
  if (mode === 'quiz') {
    return (
      <MainLayout>
        <div className="p-8 max-w-3xl mx-auto">
          <SkillQuiz
            skillName={skillName}
            courseId={courseId || undefined}
            courseName={courseName ? decodeURIComponent(courseName) : undefined}
            weekNumber={weekNumber ? parseInt(weekNumber) : undefined}
            weekTopic={weekTopic ? decodeURIComponent(weekTopic) : undefined}
            taskId={taskId || undefined}
            questionCount={5}
            onComplete={handleQuizComplete}
            onCancel={() => navigate(-1)}
          />
        </div>
      </MainLayout>
    );
  }
  
  // Rest of the component handles coding mode...
  
  // Detect programming language from skill name for Monaco Editor
  const getEditorLanguage = (skill: string): string => {
    const skillLower = skill.toLowerCase();
    const languageMap: Record<string, string> = {
      'javascript': 'javascript',
      'js': 'javascript',
      'typescript': 'typescript',
      'ts': 'typescript',
      'python': 'python',
      'java': 'java',
      'c++': 'cpp',
      'cpp': 'cpp',
      'c#': 'csharp',
      'csharp': 'csharp',
      'go': 'go',
      'golang': 'go',
      'rust': 'rust',
      'ruby': 'ruby',
      'php': 'php',
      'swift': 'swift',
      'kotlin': 'kotlin',
      'sql': 'sql',
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'react': 'javascript',
      'vue': 'javascript',
      'angular': 'typescript',
      'node': 'javascript',
      'express': 'javascript',
      'mongodb': 'javascript',
      'graphql': 'graphql',
    };
    
    // Check if skill name contains any known language
    for (const [key, lang] of Object.entries(languageMap)) {
      if (skillLower.includes(key)) {
        return lang;
      }
    }
    
    // Default to JavaScript for unknown skills
    return 'javascript';
  };
  
  const editorLanguage = getEditorLanguage(skillName);
  
  const [sessionState, setSessionState] = useState<SessionState>('idle');
  const [sessionId, setSessionId] = useState<string>('');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [currentHintIndex, setCurrentHintIndex] = useState<number>(0);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [finalResult, setFinalResult] = useState<FinalResult | null>(null);
  
  // Regulation engine state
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
  
  // Stats for the session
  const [challengeCount, setChallengeCount] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  
  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (sessionState === 'active' && elapsedTime < targetDuration * 60) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [sessionState, elapsedTime, targetDuration]);
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const startSession = async () => {
    if (!skillName) {
      navigate('/');
      return;
    }
    
    // Check eligibility with regulation engine (for timed/pressure modes)
    if (mode === 'coding') {
      try {
        const eligibility = await regulationApi.checkPracticeEligibility('timed', skillName);
        if (!eligibility.allowed) {
          setLockModal({
            isOpen: true,
            title: 'Practice Mode Locked',
            reason: eligibility.reason,
            message: eligibility.message,
            robotMessage: eligibility.robotMessage,
            requirements: eligibility.requirements
          });
          return;
        }
      } catch (error) {
        console.error('Regulation check failed (allowing practice):', error);
        // Fail open - allow practice if regulation check fails
      }
    }
    
    setSessionState('loading');
    try {
      const response = await practiceApi.startSession({
        skillName,
        mode,
        duration: targetDuration
      });
      setSessionId(response.sessionId);
      await loadChallenge();
    } catch (error) {
      console.error('Error starting session:', error);
      setSessionState('idle');
    }
  };
  
  const loadChallenge = async () => {
    setSessionState('loading');
    setShowHint(false);
    setCurrentHintIndex(0);
    setSelectedOption(null);
    setResult(null);
    
    try {
      const response = await practiceApi.getChallenge({
        skillName,
        mode
      });
      setChallenge(response.challenge);
      if (response.challenge.starterCode) {
        setCode(response.challenge.starterCode);
      }
      setSessionState('active');
    } catch (error) {
      console.error('Error loading challenge:', error);
      setSessionState('idle');
    }
  };
  
  const submitAnswer = async () => {
    if (!challenge) return;
    
    setSessionState('submitting');
    setChallengeCount((prev) => prev + 1);
    
    try {
      const userAnswer = challenge.type === 'quiz' 
        ? selectedOption?.toString() || ''
        : code;
      
      const expectedAnswer = challenge.type === 'quiz'
        ? challenge.correctIndex?.toString() || ''
        : undefined;
      
      const response = await practiceApi.submitAnswer({
        skillName,
        challengeType: challenge.type,
        challenge,
        userAnswer,
        expectedAnswer
      });
      
      setResult(response);
      if (response.correct) {
        setCorrectCount((prev) => prev + 1);
      }
      setSessionState('result');
    } catch (error) {
      console.error('Error submitting answer:', error);
      setSessionState('active');
    }
  };
  
  const nextChallenge = () => {
    // Check if time is up
    if (elapsedTime >= targetDuration * 60) {
      completeSession();
    } else {
      loadChallenge();
    }
  };
  
  const completeSession = async () => {
    setSessionState('loading');
    
    try {
      const response = await practiceApi.completeSession({
        skillName,
        duration: Math.round(elapsedTime / 60),
        correctAnswers: correctCount,
        totalChallenges: challengeCount,
        mode,
        sessionId
      });
      
      // Mark roadmap task as complete if taskId and weekNumber are provided
      if (taskId && weekNumber && user?._id) {
        try {
          await roadmapApi.completeTask(user._id, parseInt(weekNumber), taskId);
          console.log('Roadmap task marked as complete');
        } catch (taskError) {
          console.error('Failed to mark roadmap task as complete:', taskError);
          // Don't fail the whole session if task completion fails
        }
      }
      
      setFinalResult(response);
      setSessionState('complete');
    } catch (error) {
      console.error('Error completing session:', error);
      setSessionState('idle');
    }
  };
  
  const showNextHint = () => {
    if (challenge?.hints && currentHintIndex < challenge.hints.length) {
      setShowHint(true);
      setCurrentHintIndex((prev) => Math.min(prev + 1, challenge.hints!.length));
    }
  };
  
  // Render idle state (start screen)
  if (sessionState === 'idle') {
    return (
      <MainLayout>
        <div className="p-8 max-w-2xl mx-auto">
          <div className="card-surface p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-6">
              {mode === 'coding' ? (
                <Code className="w-10 h-10 text-primary" />
              ) : (
                <HelpCircle className="w-10 h-10 text-primary" />
              )}
            </div>
            
            <h1 className="text-3xl font-bold text-foreground mb-2">
              {skillName} Practice
            </h1>
            <p className="text-muted-foreground mb-6">
              {mode === 'coding' ? 'Coding Challenges' : 'Quiz Mode'} · {targetDuration} minutes
            </p>
            
            <div className="flex items-center justify-center gap-6 mb-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{targetDuration} min</span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                <span>Adaptive difficulty</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>AI-powered</span>
              </div>
            </div>
            
            <Button size="lg" onClick={startSession} className="px-8">
              <Play className="w-5 h-5 mr-2" />
              Start Practice
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }
  
  // Render loading state
  if (sessionState === 'loading' || sessionState === 'submitting') {
    return (
      <MainLayout>
        <div className="p-8 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <RefreshCw className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">
              {sessionState === 'loading' ? 'Loading challenge...' : 'Evaluating your answer...'}
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }
  
  // Render complete state (session summary)
  if (sessionState === 'complete' && finalResult) {
    return (
      <MainLayout>
        <div className="p-8 max-w-3xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-full bg-ready/15 flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-10 h-10 text-ready" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Practice Complete!</h1>
            <p className="text-muted-foreground">{finalResult.aiFeedback.summary}</p>
          </div>
          
          {/* Performance Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="card-surface p-4 text-center">
              <p className="text-3xl font-bold text-primary">{finalResult.performance.score}%</p>
              <p className="text-xs text-muted-foreground">Score</p>
            </div>
            <div className="card-surface p-4 text-center">
              <p className="text-3xl font-bold text-ready">{finalResult.performance.correct}</p>
              <p className="text-xs text-muted-foreground">Correct</p>
            </div>
            <div className="card-surface p-4 text-center">
              <p className="text-3xl font-bold text-foreground">{finalResult.performance.total}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
            <div className="card-surface p-4 text-center">
              <p className="text-3xl font-bold text-caution">{finalResult.performance.duration}m</p>
              <p className="text-xs text-muted-foreground">Duration</p>
            </div>
          </div>
          
          {/* Skill Improvements */}
          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              Skill Progress
            </h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Mastery</span>
                  <span className="text-sm font-medium text-ready">
                    +{finalResult.improvements.mastery}%
                  </span>
                </div>
                <ProgressBar value={finalResult.skill.mastery} variant="ready" />
                <p className="text-xs text-muted-foreground mt-1">{finalResult.skill.mastery}%</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Confidence</span>
                  <span className={cn(
                    "text-sm font-medium",
                    finalResult.improvements.confidence >= 0 ? "text-ready" : "text-warning"
                  )}>
                    {finalResult.improvements.confidence >= 0 ? '+' : ''}{finalResult.improvements.confidence}%
                  </span>
                </div>
                <ProgressBar value={finalResult.skill.confidence} variant="primary" />
                <p className="text-xs text-muted-foreground mt-1">{finalResult.skill.confidence}%</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Retention</span>
                  <span className="text-sm font-medium text-ready">
                    +{finalResult.improvements.retention}%
                  </span>
                </div>
                <ProgressBar value={finalResult.skill.retention} variant="caution" />
                <p className="text-xs text-muted-foreground mt-1">{finalResult.skill.retention}%</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Stability</span>
                  <span className="text-sm font-medium text-ready">
                    +{finalResult.improvements.stability}%
                  </span>
                </div>
                <ProgressBar value={finalResult.skill.stability} variant="warning" />
                <p className="text-xs text-muted-foreground mt-1">{finalResult.skill.stability}%</p>
              </div>
            </div>
          </div>
          
          {/* AI Feedback */}
          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              AI Feedback
            </h2>
            
            <div className="space-y-4">
              {finalResult.aiFeedback.strengths.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-ready mb-2">Strengths</h3>
                  <ul className="space-y-1">
                    {finalResult.aiFeedback.strengths.map((s, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-ready mt-0.5 flex-shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {finalResult.aiFeedback.improvements.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-caution mb-2">Areas to Improve</h3>
                  <ul className="space-y-1">
                    {finalResult.aiFeedback.improvements.map((s, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <Target className="w-4 h-4 text-caution mt-0.5 flex-shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-sm text-foreground">{finalResult.aiFeedback.motivation}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-foreground mb-2">Next Steps</h3>
                <p className="text-sm text-muted-foreground">{finalResult.aiFeedback.nextSteps}</p>
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate('/')} className="flex-1">
              Back to Dashboard
            </Button>
            <Button onClick={() => {
              setSessionState('idle');
              setElapsedTime(0);
              setChallengeCount(0);
              setCorrectCount(0);
              setFinalResult(null);
            }} className="flex-1">
              Practice Again
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }
  
  // Render active challenge or result
  return (
    <MainLayout>
      <div className="p-4 lg:p-8 space-y-4">
        {/* Header with timer and stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-foreground">{skillName}</h1>
            <span className="px-3 py-1 rounded-full bg-primary/15 text-primary text-sm font-medium">
              {mode === 'coding' ? 'Coding' : 'Quiz'}
            </span>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="w-4 h-4 text-ready" />
              <span className="text-foreground font-medium">{correctCount}/{challengeCount}</span>
            </div>
            
            <div className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg font-bold",
              elapsedTime >= targetDuration * 60 ? "bg-warning/15 text-warning" : "bg-primary/15 text-primary"
            )}>
              <Clock className="w-5 h-5" />
              {formatTime(elapsedTime)} / {formatTime(targetDuration * 60)}
            </div>
            
            <Button variant="outline" size="sm" onClick={completeSession}>
              End Session
            </Button>
          </div>
        </div>
        
        {/* Progress bar */}
        <ProgressBar 
          value={(elapsedTime / (targetDuration * 60)) * 100} 
          variant={elapsedTime >= targetDuration * 60 ? 'warning' : 'primary'} 
          size="sm"
        />
        
        {/* Challenge content */}
        {challenge && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left side - Challenge */}
            <div className="card-surface p-6 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-2">
                  {challenge.title || 'Challenge'}
                </h2>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {challenge.description || challenge.question}
                </p>
              </div>
              
              {/* Quiz options */}
              {challenge.type === 'quiz' && challenge.options && (
                <div className="space-y-2">
                  {challenge.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => !result && setSelectedOption(index)}
                      disabled={!!result}
                      className={cn(
                        "w-full p-4 rounded-lg border text-left transition-all",
                        selectedOption === index && !result && "border-primary bg-primary/10",
                        result && index === challenge.correctIndex && "border-ready bg-ready/10",
                        result && selectedOption === index && index !== challenge.correctIndex && "border-warning bg-warning/10",
                        !result && selectedOption !== index && "border-border hover:border-primary/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                          selectedOption === index ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                        )}>
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="text-foreground">{option}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Hints - Collapsed by default */}
              {challenge.hints && challenge.hints.length > 0 && (
                <div className="border-t border-border pt-4">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={showNextHint}
                    disabled={currentHintIndex >= challenge.hints.length}
                    className="text-caution hover:text-caution"
                  >
                    <Lightbulb className="w-4 h-4 mr-2" />
                    {showHint ? `Show Next Hint (${currentHintIndex}/${challenge.hints.length})` : `Need a Hint? (${challenge.hints.length} available)`}
                  </Button>
                  
                  {showHint && currentHintIndex > 0 && (
                    <div className="mt-3 p-4 rounded-lg bg-caution/10 border border-caution/20 space-y-2">
                      {challenge.hints.slice(0, currentHintIndex).map((hint, i) => (
                        <p key={i} className="text-sm text-foreground flex gap-2">
                          <Lightbulb className="w-4 h-4 text-caution flex-shrink-0 mt-0.5" />
                          {hint}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
              
              {/* Test cases for coding - Show only first 2 */}
              {challenge.type === 'coding' && challenge.testCases && (
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-2">Sample Test Cases</h3>
                  <div className="space-y-2">
                    {challenge.testCases.slice(0, 2).map((tc, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 font-mono text-sm">
                        <div><span className="text-muted-foreground">Input:</span> {tc.input}</div>
                        <div><span className="text-muted-foreground">Expected:</span> {tc.expectedOutput}</div>
                      </div>
                    ))}
                  </div>
                  {challenge.testCases.length > 2 && (
                    <p className="text-xs text-muted-foreground mt-2">+{challenge.testCases.length - 2} more test case(s) will be checked</p>
                  )}
                </div>
              )}
            </div>
            
            {/* Right side - Code editor or result */}
            <div className="card-surface p-6 space-y-4">
              {challenge.type === 'coding' && !result && (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-foreground">Your Solution</h3>
                  </div>
                  <div className="h-[450px] rounded-lg overflow-hidden border border-border">
                    <Editor
                      height="100%"
                      language={editorLanguage}
                      theme="vs-dark"
                      value={code}
                      onChange={(value) => setCode(value || '')}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        padding: { top: 16 },
                        scrollBeyondLastLine: false,
                      }}
                    />
                  </div>
                </>
              )}
              
              {/* Result display */}
              {result && (
                <div className="space-y-4">
                  <div className={cn(
                    "p-4 rounded-lg flex items-center gap-3",
                    result.correct ? "bg-ready/15" : "bg-warning/15"
                  )}>
                    {result.correct ? (
                      <CheckCircle className="w-8 h-8 text-ready" />
                    ) : (
                      <XCircle className="w-8 h-8 text-warning" />
                    )}
                    <div>
                      <p className={cn(
                        "font-semibold text-lg",
                        result.correct ? "text-ready" : "text-warning"
                      )}>
                        {result.correct ? 'Correct!' : 'Not Quite'}
                      </p>
                      <p className="text-sm text-muted-foreground">Score: {result.score}%</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-foreground mb-2">Feedback</h3>
                    <p className="text-sm text-muted-foreground">{result.feedback}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-foreground mb-2">Explanation</h3>
                    <p className="text-sm text-muted-foreground">{result.explanation}</p>
                  </div>
                  
                  {result.hints && result.hints.length > 0 && !result.correct && (
                    <div>
                      <h3 className="text-sm font-medium text-foreground mb-2">Tips for Next Time</h3>
                      <ul className="space-y-1">
                        {result.hints.map((hint, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                            {hint}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              {/* Action buttons */}
              <div className="flex gap-3 pt-4">
                {!result ? (
                  <Button 
                    className="flex-1" 
                    onClick={submitAnswer}
                    disabled={challenge.type === 'quiz' ? selectedOption === null : !code.trim()}
                  >
                    Submit Answer
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={completeSession} className="flex-1">
                      End Session
                    </Button>
                    <Button onClick={nextChallenge} className="flex-1">
                      Next Challenge
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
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
        actionLabel="Practice Untimed"
        onActionClick={() => navigate(`/practice?skill=${skillName}&mode=quiz`)}
      />
    </MainLayout>
  );
};

export default Practice;
