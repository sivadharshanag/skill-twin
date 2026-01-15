import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/shared/ProgressBar';
import {
  Clock,
  CheckCircle,
  XCircle,
  Flag,
  ChevronLeft,
  ChevronRight,
  Play,
  Trophy,
  Target,
  Lightbulb,
  Zap,
  RefreshCw,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { placementPrepApi } from '@/lib/api';

interface AptitudeTrainingProps {
  categoryId: string;
  subcategoryId?: string;
  onComplete?: () => void;
  onBack?: () => void;
}

interface Question {
  id: string;
  question: string;
  options: string[];
}

interface GradedAnswer {
  questionId: string;
  question: string;
  options: string[];
  correctAnswer: number;
  userAnswer: number;
  isCorrect: boolean;
  timeSpent: number;
  explanation: string;
  shortcutMethod: string;
}

type TestState = 'ready' | 'testing' | 'reviewing' | 'results';

export function AptitudeTraining({ categoryId, subcategoryId, onComplete, onBack }: AptitudeTrainingProps) {
  // Test state
  const [testState, setTestState] = useState<TestState>('ready');
  const [testId, setTestId] = useState('');
  const [category, setCategory] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [timeLimit, setTimeLimit] = useState(0);
  
  // During test
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, { answer: number; timeSpent: number }>>(new Map());
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Results
  const [results, setResults] = useState<{
    correctCount: number;
    totalQuestions: number;
    percentage: number;
    passed: boolean;
    answers: GradedAnswer[];
  } | null>(null);
  const [reviewIndex, setReviewIndex] = useState(0);
  
  // Loading
  const [loading, setLoading] = useState(false);
  
  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (testState === 'testing' && startTime > 0) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - startTime);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [testState, startTime]);
  
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const startTest = async () => {
    setLoading(true);
    try {
      const response = await placementPrepApi.generateAptitudeTest({
        categoryId,
        subcategoryId,
        questionCount: 10
      });
      
      if (response.success) {
        setTestId(response.data.testId);
        setCategory(response.data.category);
        setQuestions(response.data.questions);
        setTimeLimit(response.data.timeLimit * 1000); // Convert to ms
        setAnswers(new Map());
        setFlaggedQuestions(new Set());
        setCurrentIndex(0);
        setStartTime(Date.now());
        setQuestionStartTime(Date.now());
        setTestState('testing');
      }
    } catch (error) {
      console.error('Failed to start test:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const selectAnswer = (answerIndex: number) => {
    const currentQuestion = questions[currentIndex];
    const timeSpent = Date.now() - questionStartTime;
    
    const newAnswers = new Map(answers);
    newAnswers.set(currentQuestion.id, { answer: answerIndex, timeSpent });
    setAnswers(newAnswers);
  };
  
  const toggleFlag = () => {
    const currentQuestion = questions[currentIndex];
    const newFlagged = new Set(flaggedQuestions);
    if (newFlagged.has(currentQuestion.id)) {
      newFlagged.delete(currentQuestion.id);
    } else {
      newFlagged.add(currentQuestion.id);
    }
    setFlaggedQuestions(newFlagged);
  };
  
  const goToNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setQuestionStartTime(Date.now());
    }
  };
  
  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setQuestionStartTime(Date.now());
    }
  };
  
  const submitTest = async () => {
    setLoading(true);
    try {
      const answersArray = Array.from(answers.entries()).map(([questionId, data]) => ({
        questionId,
        answer: data.answer,
        timeSpent: data.timeSpent
      }));
      
      const response = await placementPrepApi.submitAptitudeTest({
        categoryId,
        subcategoryId,
        answers: answersArray,
        totalTimeSpent: Date.now() - startTime
      });
      
      if (response.success) {
        setResults(response.data);
        setTestState('results');
      }
    } catch (error) {
      console.error('Failed to submit test:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const startReview = () => {
    setReviewIndex(0);
    setTestState('reviewing');
  };
  
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers.get(currentQuestion.id) : undefined;
  const answeredCount = answers.size;
  const progressPercent = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;
  const remainingTime = Math.max(0, timeLimit - elapsedTime);
  
  // Ready state
  if (testState === 'ready') {
    return (
      <div className="card-surface p-8 max-w-2xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 rounded-2xl bg-caution/10 flex items-center justify-center mx-auto">
          <Target className="w-10 h-10 text-caution" />
        </div>
        
        <div>
          <h2 className="text-2xl font-bold text-foreground">Aptitude Test</h2>
          <p className="text-muted-foreground mt-2">
            {subcategoryId ? `${subcategoryId} Questions` : 'Mixed Questions from All Topics'}
          </p>
        </div>
        
        <div className="grid grid-cols-3 gap-4 py-4">
          <div className="p-4 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-foreground">10</p>
            <p className="text-sm text-muted-foreground">Questions</p>
          </div>
          <div className="p-4 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-foreground">15</p>
            <p className="text-sm text-muted-foreground">Minutes</p>
          </div>
          <div className="p-4 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-foreground">70%</p>
            <p className="text-sm text-muted-foreground">Pass Score</p>
          </div>
        </div>
        
        <div className="space-y-3 text-left bg-muted/20 rounded-xl p-4">
          <h4 className="font-semibold text-foreground">Instructions:</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-ready shrink-0 mt-0.5" />
              <span>Read each question carefully before selecting an answer</span>
            </li>
            <li className="flex items-start gap-2">
              <Flag className="w-4 h-4 text-caution shrink-0 mt-0.5" />
              <span>Use the flag option to mark questions for review</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>Manage your time - 90 seconds per question average</span>
            </li>
            <li className="flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>After submission, you'll see explanations and shortcut methods</span>
            </li>
          </ul>
        </div>
        
        <Button
          onClick={startTest}
          disabled={loading}
          className="w-full py-6 text-lg bg-caution hover:bg-caution/90"
        >
          {loading ? (
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
          ) : (
            <Play className="w-5 h-5 mr-2" />
          )}
          Start Test
        </Button>
      </div>
    );
  }
  
  // Testing state
  if (testState === 'testing' && currentQuestion) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Question {currentIndex + 1} of {questions.length}
            </h2>
            <p className="text-sm text-muted-foreground">{category}</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="w-4 h-4 text-ready" />
              <span>{answeredCount}/{questions.length}</span>
            </div>
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono",
              remainingTime < 60000 ? "bg-warning/10 text-warning" : "bg-primary/10 text-primary"
            )}>
              <Clock className="w-4 h-4" />
              {formatTime(remainingTime)}
            </div>
          </div>
        </div>
        
        {/* Progress */}
        <ProgressBar value={progressPercent} variant="primary" size="sm" />
        
        {/* Question Card */}
        <div className="card-surface p-6 space-y-6">
          <div className="flex items-start justify-between">
            <h3 className="text-xl font-medium text-foreground flex-1 pr-4">
              {currentQuestion.question}
            </h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFlag}
              className={cn(
                "shrink-0",
                flaggedQuestions.has(currentQuestion.id) && "text-warning"
              )}
            >
              <Flag className="w-5 h-5" />
            </Button>
          </div>
          
          {/* Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => selectAnswer(index)}
                className={cn(
                  "w-full p-4 rounded-xl border-2 text-left transition-all",
                  currentAnswer?.answer === index
                    ? "border-caution bg-caution/10"
                    : "border-border hover:border-caution/50 hover:bg-muted/30"
                )}
              >
                <div className="flex items-center gap-4">
                  <span className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-colors",
                    currentAnswer?.answer === index
                      ? "bg-caution text-white"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="text-foreground flex-1">{option}</span>
                  {currentAnswer?.answer === index && (
                    <CheckCircle className="w-5 h-5 text-caution" />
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
            onClick={goToPrev}
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>
          
          {/* Question dots */}
          <div className="flex gap-1.5 flex-wrap justify-center max-w-md">
            {questions.map((q, i) => (
              <button
                key={i}
                onClick={() => {
                  setCurrentIndex(i);
                  setQuestionStartTime(Date.now());
                }}
                className={cn(
                  "w-3 h-3 rounded-full transition-all relative",
                  i === currentIndex
                    ? "bg-caution scale-125"
                    : answers.has(q.id)
                    ? "bg-ready"
                    : "bg-muted",
                  flaggedQuestions.has(q.id) && "ring-2 ring-warning ring-offset-1"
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
              onClick={submitTest}
              disabled={loading}
              className="bg-caution hover:bg-caution/90"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Submit Test
            </Button>
          )}
        </div>
        
        {/* Warning */}
        {answeredCount < questions.length && (
          <p className="text-center text-sm text-muted-foreground">
            {questions.length - answeredCount} questions unanswered
            {flaggedQuestions.size > 0 && ` • ${flaggedQuestions.size} flagged for review`}
          </p>
        )}
      </div>
    );
  }
  
  // Results state
  if (testState === 'results' && results) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        {/* Results Card */}
        <div className={cn(
          "card-surface p-8 text-center space-y-6",
          results.passed ? "border-ready/30" : "border-warning/30"
        )}>
          <div className={cn(
            "w-24 h-24 rounded-full flex items-center justify-center mx-auto",
            results.passed ? "bg-ready/10" : "bg-warning/10"
          )}>
            {results.passed ? (
              <Trophy className="w-12 h-12 text-ready" />
            ) : (
              <Target className="w-12 h-12 text-warning" />
            )}
          </div>
          
          <div>
            <h2 className="text-3xl font-bold text-foreground">
              {results.percentage}%
            </h2>
            <p className={cn(
              "text-lg font-medium mt-1",
              results.passed ? "text-ready" : "text-warning"
            )}>
              {results.passed ? 'Test Passed!' : 'Keep Practicing!'}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-ready/10 rounded-xl">
              <p className="text-2xl font-bold text-ready">{results.correctCount}</p>
              <p className="text-sm text-muted-foreground">Correct</p>
            </div>
            <div className="p-4 bg-warning/10 rounded-xl">
              <p className="text-2xl font-bold text-warning">{results.totalQuestions - results.correctCount}</p>
              <p className="text-sm text-muted-foreground">Incorrect</p>
            </div>
            <div className="p-4 bg-primary/10 rounded-xl">
              <p className="text-2xl font-bold text-primary">{formatTime(elapsedTime)}</p>
              <p className="text-sm text-muted-foreground">Time Taken</p>
            </div>
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={startReview}>
              <BookOpen className="w-4 h-4 mr-2" />
              Review Answers
            </Button>
            <Button className="flex-1 bg-caution hover:bg-caution/90" onClick={() => {
              setTestState('ready');
              setResults(null);
            }}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </div>
        
        <Button variant="outline" className="w-full" onClick={onComplete}>
          <ArrowRight className="w-4 h-4 mr-2" />
          Continue to Next Topic
        </Button>
      </div>
    );
  }
  
  // Review state
  if (testState === 'reviewing' && results) {
    const reviewQuestion = results.answers[reviewIndex];
    
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Question {reviewIndex + 1} of {results.answers.length}
            </h2>
            <p className="text-sm text-muted-foreground">Review Mode</p>
          </div>
          <Button variant="outline" onClick={() => setTestState('results')}>
            Back to Results
          </Button>
        </div>
        
        {/* Question */}
        <div className="card-surface p-6 space-y-6">
          <div className="flex items-start gap-3">
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
              reviewQuestion.isCorrect ? "bg-ready/10" : "bg-warning/10"
            )}>
              {reviewQuestion.isCorrect ? (
                <CheckCircle className="w-5 h-5 text-ready" />
              ) : (
                <XCircle className="w-5 h-5 text-warning" />
              )}
            </div>
            <h3 className="text-lg font-medium text-foreground">
              {reviewQuestion.question}
            </h3>
          </div>
          
          {/* Options with correct/incorrect */}
          <div className="space-y-3">
            {reviewQuestion.options.map((option, index) => {
              const isCorrect = index === reviewQuestion.correctAnswer;
              const isUserAnswer = index === reviewQuestion.userAnswer;
              
              return (
                <div
                  key={index}
                  className={cn(
                    "w-full p-4 rounded-xl border-2 transition-all",
                    isCorrect
                      ? "border-ready bg-ready/10"
                      : isUserAnswer && !isCorrect
                      ? "border-warning bg-warning/10"
                      : "border-border"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <span className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold",
                      isCorrect
                        ? "bg-ready text-white"
                        : isUserAnswer && !isCorrect
                        ? "bg-warning text-white"
                        : "bg-muted text-muted-foreground"
                    )}>
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-foreground flex-1">{option}</span>
                    {isCorrect && (
                      <CheckCircle className="w-5 h-5 text-ready" />
                    )}
                    {isUserAnswer && !isCorrect && (
                      <XCircle className="w-5 h-5 text-warning" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Explanation */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-foreground text-sm">Explanation</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {reviewQuestion.explanation}
                </p>
              </div>
            </div>
            
            {reviewQuestion.shortcutMethod && (
              <div className="flex items-start gap-3 pt-3 border-t border-primary/10">
                <Zap className="w-5 h-5 text-caution shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-foreground text-sm">Interview Shortcut</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    {reviewQuestion.shortcutMethod}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setReviewIndex(prev => prev - 1)}
            disabled={reviewIndex === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>
          
          <div className="flex gap-1.5">
            {results.answers.map((a, i) => (
              <button
                key={i}
                onClick={() => setReviewIndex(i)}
                className={cn(
                  "w-3 h-3 rounded-full transition-all",
                  i === reviewIndex
                    ? "bg-primary scale-125"
                    : a.isCorrect
                    ? "bg-ready"
                    : "bg-warning"
                )}
              />
            ))}
          </div>
          
          <Button
            onClick={() => setReviewIndex(prev => prev + 1)}
            disabled={reviewIndex === results.answers.length - 1}
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    );
  }
  
  return null;
}
