import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { skillQuizApi, SkillQuizQuestion, SkillQuizResult, SkillQuizHistoryItem } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/shared/ProgressBar';
import {
  Clock,
  CheckCircle,
  XCircle,
  Sparkles,
  ArrowRight,
  Trophy,
  Target,
  RefreshCw,
  ChevronRight,
  Award,
  History,
  RotateCcw,
  AlertCircle,
  BookOpen,
  Brain,
  Lightbulb
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SkillQuizProps {
  skillName: string;
  courseId?: string;
  courseName?: string;
  weekNumber?: number;
  weekTopic?: string;
  taskId?: string;
  questionCount?: number;
  onComplete?: (result: SkillQuizResult) => void;
  onCancel?: () => void;
}

type QuizState = 'idle' | 'loading' | 'quiz' | 'review' | 'result' | 'history';

export function SkillQuiz({
  skillName,
  courseId,
  courseName,
  weekNumber,
  weekTopic,
  taskId,
  questionCount = 5,
  onComplete,
  onCancel
}: SkillQuizProps) {
  const navigate = useNavigate();
  
  // Quiz state
  const [quizState, setQuizState] = useState<QuizState>('idle');
  const [attemptId, setAttemptId] = useState<string>('');
  const [questions, setQuestions] = useState<SkillQuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, { answer: number; timeSpent: number }>>(new Map());
  const [result, setResult] = useState<SkillQuizResult | null>(null);
  const [history, setHistory] = useState<SkillQuizHistoryItem[]>([]);
  const [bestScore, setBestScore] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  // Timer
  const [startTime, setStartTime] = useState<number>(0);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, [skillName]);
  
  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (quizState === 'quiz' && startTime > 0) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - startTime);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [quizState, startTime]);
  
  const loadHistory = async () => {
    try {
      const response = await skillQuizApi.getHistory(skillName, { limit: 5 });
      if (response.success) {
        setHistory(response.data.attempts);
        setBestScore(response.data.bestScore);
      }
    } catch (err) {
      console.error('Failed to load quiz history:', err);
    }
  };
  
  const startQuiz = async () => {
    setQuizState('loading');
    setError(null);
    
    try {
      const response = await skillQuizApi.generate({
        skillName,
        courseId,
        courseName,
        weekNumber,
        weekTopic,
        taskId,
        questionCount
      });
      
      if (response.success) {
        setAttemptId(response.data.attemptId);
        setQuestions(response.data.questions);
        setCurrentIndex(0);
        setAnswers(new Map());
        setStartTime(Date.now());
        setQuestionStartTime(Date.now());
        setQuizState('quiz');
      } else {
        throw new Error('Failed to generate quiz');
      }
    } catch (err: any) {
      console.error('Error starting quiz:', err);
      setError(err.message || 'Failed to start quiz');
      setQuizState('idle');
    }
  };
  
  const selectAnswer = (answerIndex: number) => {
    if (quizState !== 'quiz') return;
    
    const currentQuestion = questions[currentIndex];
    const timeSpent = Date.now() - questionStartTime;
    
    const newAnswers = new Map(answers);
    newAnswers.set(currentQuestion._id, { answer: answerIndex, timeSpent });
    setAnswers(newAnswers);
  };
  
  const goToNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setQuestionStartTime(Date.now());
    }
  };
  
  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setQuestionStartTime(Date.now());
    }
  };
  
  const submitQuiz = async () => {
    setQuizState('loading');
    
    try {
      const answersArray = Array.from(answers.entries()).map(([questionId, data]) => ({
        questionId,
        answer: data.answer,
        timeSpent: data.timeSpent
      }));
      
      const response = await skillQuizApi.submit({
        attemptId,
        answers: answersArray,
        totalTimeSpent: Date.now() - startTime
      });
      
      if (response.success) {
        setResult(response.data);
        setQuizState('result');
        onComplete?.(response.data);
        loadHistory(); // Refresh history after completion
      } else {
        throw new Error('Failed to submit quiz');
      }
    } catch (err: any) {
      console.error('Error submitting quiz:', err);
      setError(err.message || 'Failed to submit quiz');
      setQuizState('quiz');
    }
  };
  
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers.get(currentQuestion._id) : undefined;
  const answeredCount = answers.size;
  const progressPercent = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;
  
  // Render loading state
  if (quizState === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <RefreshCw className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-muted-foreground">Generating your personalized quiz...</p>
      </div>
    );
  }
  
  // Render idle/start state
  if (quizState === 'idle') {
    return (
      <div className="space-y-6">
        {/* Quiz intro card */}
        <div className="card-surface p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-4">
            <Brain className="w-8 h-8 text-primary" />
          </div>
          
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Practice Quiz
          </h2>
          <p className="text-muted-foreground mb-2">
            {weekTopic || skillName}
          </p>
          {courseName && (
            <p className="text-sm text-muted-foreground mb-4">
              From: {courseName} {weekNumber ? `• Week ${weekNumber}` : ''}
            </p>
          )}
          
          <div className="flex items-center justify-center gap-6 mb-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>{questionCount} Questions</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>AI-Generated</span>
            </div>
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              <span>Adaptive</span>
            </div>
          </div>
          
          {error && (
            <div className="p-3 mb-4 rounded-lg bg-warning/10 text-warning text-sm flex items-center gap-2 justify-center">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
          
          <div className="flex gap-3 justify-center">
            {onCancel && (
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button size="lg" onClick={startQuiz} className="px-8">
              <Sparkles className="w-5 h-5 mr-2" />
              Start Quiz
            </Button>
          </div>
        </div>
        
        {/* Previous attempts */}
        {history.length > 0 && (
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <History className="w-5 h-5 text-muted-foreground" />
                Previous Attempts
              </h3>
              {bestScore > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span className="text-foreground font-medium">Best: {bestScore}%</span>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              {history.slice(0, 3).map((attempt, i) => (
                <div
                  key={attempt._id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                      attempt.passed ? "bg-ready/15 text-ready" : "bg-warning/15 text-warning"
                    )}>
                      #{attempt.attemptNumber}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {attempt.score}/{attempt.totalQuestions} correct
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(attempt.completedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-lg font-bold",
                      attempt.percentage >= 70 ? "text-ready" : "text-warning"
                    )}>
                      {attempt.percentage}%
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(attempt.totalTimeSpent)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
  
  // Render quiz state
  if (quizState === 'quiz' && currentQuestion) {
    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Question {currentIndex + 1} of {questions.length}
            </h2>
            <p className="text-sm text-muted-foreground">{weekTopic || skillName}</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="w-4 h-4 text-ready" />
              <span>{answeredCount}/{questions.length} answered</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-mono">
              <Clock className="w-4 h-4" />
              {formatTime(elapsedTime)}
            </div>
          </div>
        </div>
        
        {/* Progress */}
        <ProgressBar value={progressPercent} variant="primary" size="sm" />
        
        {/* Question card */}
        <div className="card-surface p-6">
          <div className="flex items-start gap-3 mb-6">
            <span className={cn(
              "px-2 py-1 rounded text-xs font-medium",
              currentQuestion.difficulty === 'easy' ? "bg-ready/15 text-ready" :
              currentQuestion.difficulty === 'medium' ? "bg-caution/15 text-caution" :
              "bg-warning/15 text-warning"
            )}>
              {currentQuestion.difficulty}
            </span>
            <span className="px-2 py-1 rounded text-xs font-medium bg-muted text-muted-foreground">
              {currentQuestion.type}
            </span>
          </div>
          
          <h3 className="text-xl font-medium text-foreground mb-6">
            {currentQuestion.question}
          </h3>
          
          {/* Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => selectAnswer(index)}
                className={cn(
                  "w-full p-4 rounded-xl border-2 text-left transition-all",
                  currentAnswer?.answer === index
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50 hover:bg-muted/30"
                )}
              >
                <div className="flex items-center gap-4">
                  <span className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-colors",
                    currentAnswer?.answer === index
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="text-foreground flex-1">{option}</span>
                  {currentAnswer?.answer === index && (
                    <CheckCircle className="w-5 h-5 text-primary" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
        
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={goToPrevious}
            disabled={currentIndex === 0}
          >
            Previous
          </Button>
          
          {/* Question dots */}
          <div className="flex gap-1.5">
            {questions.map((q, i) => (
              <button
                key={i}
                onClick={() => {
                  setCurrentIndex(i);
                  setQuestionStartTime(Date.now());
                }}
                className={cn(
                  "w-3 h-3 rounded-full transition-all",
                  i === currentIndex
                    ? "bg-primary scale-125"
                    : answers.has(q._id)
                    ? "bg-ready"
                    : "bg-muted"
                )}
              />
            ))}
          </div>
          
          {currentIndex < questions.length - 1 ? (
            <Button onClick={goToNext}>
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={submitQuiz}
              disabled={answeredCount < questions.length}
              className="bg-ready hover:bg-ready/90"
            >
              Submit Quiz
              <CheckCircle className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
        
        {/* Warning if not all answered */}
        {currentIndex === questions.length - 1 && answeredCount < questions.length && (
          <p className="text-center text-sm text-warning">
            Please answer all {questions.length} questions before submitting
          </p>
        )}
      </div>
    );
  }
  
  // Render result state
  if (quizState === 'result' && result) {
    return (
      <div className="space-y-6">
        {/* Score header */}
        <div className="card-surface p-8 text-center">
          <div className={cn(
            "w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4",
            result.passed ? "bg-ready/15" : "bg-warning/15"
          )}>
            {result.passed ? (
              <Trophy className="w-10 h-10 text-ready" />
            ) : (
              <Target className="w-10 h-10 text-warning" />
            )}
          </div>
          
          <h2 className="text-3xl font-bold text-foreground mb-2">
            {result.passed ? 'Great Job!' : 'Keep Practicing!'}
          </h2>
          
          <div className={cn(
            "text-6xl font-bold mb-2",
            result.percentage >= 70 ? "text-ready" : "text-warning"
          )}>
            {result.percentage}%
          </div>
          
          <p className="text-muted-foreground">
            {result.score} of {result.totalQuestions} correct • {formatTime(result.totalTimeSpent)}
          </p>
        </div>
        
        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-4">
          <div className="card-surface p-4 text-center">
            <p className="text-2xl font-bold text-ready">{result.score}</p>
            <p className="text-xs text-muted-foreground">Correct</p>
          </div>
          <div className="card-surface p-4 text-center">
            <p className="text-2xl font-bold text-warning">{result.totalQuestions - result.score}</p>
            <p className="text-xs text-muted-foreground">Incorrect</p>
          </div>
          <div className="card-surface p-4 text-center">
            <p className="text-2xl font-bold text-foreground">
              {Math.round(result.averageTimePerQuestion / 1000)}s
            </p>
            <p className="text-xs text-muted-foreground">Avg Time</p>
          </div>
        </div>
        
        {/* AI Feedback */}
        {result.aiFeedback && (
          <div className="card-surface p-6 space-y-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              AI Feedback
            </h3>
            
            <p className="text-muted-foreground">{result.aiFeedback.summary}</p>
            
            {result.aiFeedback.strengths?.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-ready mb-2">Strengths</h4>
                <ul className="space-y-1">
                  {result.aiFeedback.strengths.map((s, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-ready mt-0.5 flex-shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {result.aiFeedback.areasToImprove?.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-caution mb-2">Areas to Improve</h4>
                <ul className="space-y-1">
                  {result.aiFeedback.areasToImprove.map((s, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 text-caution mt-0.5 flex-shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {result.aiFeedback.encouragement && (
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-sm text-foreground">{result.aiFeedback.encouragement}</p>
              </div>
            )}
          </div>
        )}
        
        {/* Question review */}
        <div className="card-surface p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Question Review</h3>
          
          <div className="space-y-4">
            {result.questions.map((q, i) => (
              <div
                key={q._id}
                className={cn(
                  "p-4 rounded-lg border-l-4",
                  q.isCorrect ? "bg-ready/5 border-ready" : "bg-warning/5 border-warning"
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
                    q.isCorrect ? "bg-ready/15 text-ready" : "bg-warning/15 text-warning"
                  )}>
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground mb-2">{q.question}</p>
                    
                    <div className="space-y-1 text-sm">
                      <p className={cn(
                        "flex items-center gap-2",
                        q.isCorrect ? "text-ready" : "text-warning"
                      )}>
                        {q.isCorrect ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        Your answer: {q.options[q.userAnswer!]}
                      </p>
                      
                      {!q.isCorrect && (
                        <p className="text-ready flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Correct: {q.options[q.correctAnswer!]}
                        </p>
                      )}
                    </div>
                    
                    {q.explanation && (
                      <p className="text-xs text-muted-foreground mt-2 p-2 bg-muted/30 rounded">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={() => {
              setQuizState('idle');
              setResult(null);
            }}
            className="flex-1"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          {onCancel && (
            <Button onClick={onCancel} className="flex-1">
              Done
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    );
  }
  
  return null;
}

export default SkillQuiz;
