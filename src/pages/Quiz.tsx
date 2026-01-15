import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { 
  Clock, CheckCircle, XCircle, ArrowRight, ArrowLeft,
  Trophy, Target, Zap, Brain, TrendingUp, Loader2,
  AlertCircle, Play, RotateCcw, Award, Timer
} from 'lucide-react';
import { quizApi } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Question {
  _id: string;
  question: string;
  type: string;
  options: Array<{ text: string; isCorrect?: boolean }>;
  difficulty: string;
  points: number;
  timeLimit: number;
}

interface Quiz {
  _id: string;
  title: string;
  description: string;
  questions: Question[];
  passingScore: number;
  timeLimit?: number;
}

interface Answer {
  questionId: string;
  answer: string;
  timeSpent: number;
  startTime: number;
}

export default function Quiz() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  
  // Quiz State
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Quiz Taking State
  const [started, setStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  
  // Timer State
  const [questionTime, setQuestionTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  
  // Results State
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (quizId) {
      fetchQuiz();
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quizId]);

  // Timer effect
  useEffect(() => {
    if (started && !submitted) {
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - questionStartTime) / 1000);
        setQuestionTime(elapsed);
        setTotalTime(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);
      
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [started, submitted, questionStartTime]);

  const fetchQuiz = async () => {
    try {
      setLoading(true);
      const response = await quizApi.getQuiz(quizId!);
      setQuiz(response.data);
    } catch (err: any) {
      console.error('Error fetching quiz:', err);
      setError(err.message || 'Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = async () => {
    try {
      await quizApi.startQuiz(quizId!);
      setStarted(true);
      startTimeRef.current = Date.now();
      setQuestionStartTime(Date.now());
    } catch (err) {
      console.error('Error starting quiz:', err);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    setSelectedAnswer(answer);
  };

  const handleNextQuestion = () => {
    if (!selectedAnswer) return;
    
    // Record answer with time spent
    const timeSpent = Date.now() - questionStartTime;
    const newAnswer: Answer = {
      questionId: quiz!.questions[currentQuestionIndex]._id,
      answer: selectedAnswer,
      timeSpent,
      startTime: questionStartTime
    };
    
    setAnswers([...answers, newAnswer]);
    
    // Move to next question or finish
    if (currentQuestionIndex < quiz!.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer('');
      setQuestionStartTime(Date.now());
      setQuestionTime(0);
    } else {
      submitQuiz([...answers, newAnswer]);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      // Restore previous answer if exists
      const prevAnswer = answers[currentQuestionIndex - 1];
      if (prevAnswer) {
        setSelectedAnswer(prevAnswer.answer);
      }
    }
  };

  const submitQuiz = async (finalAnswers: Answer[]) => {
    try {
      setSubmitting(true);
      const totalTimeSpent = Date.now() - startTimeRef.current;
      
      const response = await quizApi.submitQuiz(quizId!, finalAnswers, totalTimeSpent);
      setResults(response.data);
      setSubmitted(true);
      if (timerRef.current) clearInterval(timerRef.current);
    } catch (err) {
      console.error('Error submitting quiz:', err);
      setError('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getConfidenceBadge = (confidence: string) => {
    const badges = {
      high: { color: 'text-green-500 bg-green-500/10', icon: Zap, label: 'High Confidence' },
      medium: { color: 'text-yellow-500 bg-yellow-500/10', icon: Target, label: 'Medium Confidence' },
      low: { color: 'text-orange-500 bg-orange-500/10', icon: Brain, label: 'Low Confidence' }
    };
    return badges[confidence as keyof typeof badges] || badges.medium;
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (error || !quiz) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Quiz Not Available</h2>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Go Back
          </Button>
        </div>
      </MainLayout>
    );
  }

  // Quiz Start Screen
  if (!started) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto">
          <div className="bg-card border rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Trophy className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{quiz.title}</h1>
                <p className="text-muted-foreground">{quiz.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-2xl font-bold text-primary">{quiz.questions.length}</div>
                <div className="text-sm text-muted-foreground">Questions</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-2xl font-bold text-primary">{quiz.passingScore}%</div>
                <div className="text-sm text-muted-foreground">To Pass</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-2xl font-bold text-primary">
                  {quiz.timeLimit ? `${quiz.timeLimit}m` : '∞'}
                </div>
                <div className="text-sm text-muted-foreground">Time Limit</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-2xl font-bold text-primary">
                  {quiz.questions.reduce((sum, q) => sum + q.points, 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Points</div>
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-yellow-500 mt-0.5" />
                <div>
                  <div className="font-semibold text-yellow-600 mb-1">Time Tracking Active</div>
                  <p className="text-sm text-muted-foreground">
                    Your answer speed will be tracked per question. Faster, correct answers = higher confidence score!
                  </p>
                </div>
              </div>
            </div>

            <Button size="lg" className="w-full" onClick={startQuiz}>
              <Play className="w-5 h-5 mr-2" />
              Start Quiz
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Quiz Results Screen
  if (submitted && results) {
    const confidenceBadge = getConfidenceBadge(results.overallConfidence);
    const ConfidenceIcon = confidenceBadge.icon;

    return (
      <MainLayout>
        <div className="max-w-4xl mx-auto">
          {/* Results Header */}
          <div className="bg-card border rounded-2xl p-8 mb-6">
            <div className="text-center mb-6">
              <div className={cn(
                "w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center",
                results.passed ? 'bg-green-500/20' : 'bg-red-500/20'
              )}>
                {results.passed ? (
                  <Trophy className="w-12 h-12 text-green-500" />
                ) : (
                  <RotateCcw className="w-12 h-12 text-red-500" />
                )}
              </div>
              <h1 className="text-3xl font-bold mb-2">
                {results.passed ? '🎉 Quiz Passed!' : 'Keep Practicing!'}
              </h1>
              <p className="text-muted-foreground">
                {results.passed 
                  ? 'Great job! You\'ve demonstrated solid understanding.' 
                  : 'Review the material and try again when you\'re ready.'}
              </p>
            </div>

            {/* Score Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-3xl font-bold text-primary">{results.percentage}%</div>
                <div className="text-sm text-muted-foreground">Your Score</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-3xl font-bold text-primary">
                  {results.correctAnswers}/{results.totalQuestions}
                </div>
                <div className="text-sm text-muted-foreground">Correct</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className="text-3xl font-bold text-primary">{formatTime(Math.floor(results.totalTimeSpent / 1000))}</div>
                <div className="text-sm text-muted-foreground">Time Taken</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-xl">
                <div className={cn("inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold", confidenceBadge.color)}>
                  <ConfidenceIcon className="w-4 h-4" />
                  {confidenceBadge.label}
                </div>
                <div className="text-sm text-muted-foreground mt-1">Confidence</div>
              </div>
            </div>

            {/* SkillTwin Impact */}
            {results.skillTwinImpact && Object.keys(results.skillTwinImpact).length > 0 && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <span className="font-semibold text-green-600">SkillTwin Updated!</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(results.skillTwinImpact).map(([skill, impact]) => (
                    <div key={skill} className="px-3 py-2 bg-green-500/20 text-green-600 rounded-lg flex items-center gap-2">
                      <Award className="w-4 h-4" />
                      <span className="font-medium">{skill}</span>
                      <span className="text-sm">+{impact as number}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Question-by-Question Breakdown */}
          <div className="bg-card border rounded-2xl p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Question Breakdown
            </h2>
            <div className="space-y-3">
              {results.answers.map((answer: any, index: number) => {
                const timeInSeconds = Math.floor(answer.timeSpent / 1000);
                const confidenceBadge = getConfidenceBadge(answer.confidence);
                const Icon = confidenceBadge.icon;
                
                return (
                  <div 
                    key={index}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border",
                      answer.isCorrect ? 'bg-green-500/5 border-green-500/30' : 'bg-red-500/5 border-red-500/30'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {answer.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                      <div>
                        <div className="font-medium">Question {index + 1}</div>
                        <div className="text-sm text-muted-foreground flex items-center gap-2">
                          <Timer className="w-3 h-3" />
                          {formatTime(timeInSeconds)}
                          <span className="mx-2">•</span>
                          <Icon className="w-3 h-3" />
                          {answer.confidence}
                        </div>
                      </div>
                    </div>
                    <div className={cn(
                      "px-3 py-1 rounded-full text-sm font-semibold",
                      answer.isCorrect ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'
                    )}>
                      {answer.isCorrect ? 'Correct' : 'Incorrect'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate(-1)} className="flex-1">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Course
            </Button>
            {!results.passed && (
              <Button onClick={() => window.location.reload()} className="flex-1">
                <RotateCcw className="w-4 h-4 mr-2" />
                Retry Quiz
              </Button>
            )}
          </div>
        </div>
      </MainLayout>
    );
  }

  // Quiz Taking Screen
  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto">
        {/* Header with Timer */}
        <div className="bg-card border rounded-2xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-muted-foreground">
              Question {currentQuestionIndex + 1} of {quiz.questions.length}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Timer className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono font-semibold">{formatTime(questionTime)}</span>
                <span className="text-muted-foreground">this question</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono font-semibold">{formatTime(totalTime)}</span>
                <span className="text-muted-foreground">total</span>
              </div>
            </div>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-card border rounded-2xl p-8 mb-6">
          <div className="flex items-start gap-3 mb-6">
            <div className="p-2 bg-primary/10 rounded-lg">
              <div className="text-primary font-bold">{currentQuestionIndex + 1}</div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={cn(
                  "px-2 py-1 rounded-full text-xs font-semibold",
                  currentQuestion.difficulty === 'easy' ? 'bg-green-500/10 text-green-600' :
                  currentQuestion.difficulty === 'medium' ? 'bg-yellow-500/10 text-yellow-600' :
                  'bg-red-500/10 text-red-600'
                )}>
                  {currentQuestion.difficulty}
                </span>
                <span className="text-sm text-muted-foreground">{currentQuestion.points} points</span>
              </div>
              <h2 className="text-xl font-semibold">{currentQuestion.question}</h2>
            </div>
          </div>

          {/* Answer Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(option.text)}
                className={cn(
                  "w-full p-4 text-left rounded-xl border-2 transition-all",
                  selectedAnswer === option.text
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/50'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                    selectedAnswer === option.text
                      ? 'border-primary bg-primary'
                      : 'border-muted-foreground'
                  )}>
                    {selectedAnswer === option.text && (
                      <CheckCircle className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <span className={cn(
                    "font-medium",
                    selectedAnswer === option.text ? 'text-primary' : ''
                  )}>
                    {option.text}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          <Button
            onClick={handleNextQuestion}
            disabled={!selectedAnswer || submitting}
            className="flex-1"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : currentQuestionIndex === quiz.questions.length - 1 ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Submit Quiz
              </>
            ) : (
              <>
                Next Question
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </MainLayout>
  );
}
