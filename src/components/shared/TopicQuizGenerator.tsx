import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ArrowLeft,
  Sparkles,
  Loader2,
  Brain,
  Zap,
  CheckCircle,
  XCircle,
  Trophy,
  Clock,
  Target,
  ChevronRight,
  ChevronLeft,
  RotateCcw
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface TopicQuizGeneratorProps {
  onBack: () => void;
}

interface QuizQuestion {
  _id: string;
  question: string;
  options: Array<{ text: string }>;
  correctAnswer: string;
  explanation: string;
  difficulty: string;
  points: number;
}

interface Quiz {
  _id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  customTopic: string;
}

const POPULAR_TOPICS = [
  { name: 'Operating Systems', icon: '🖥️' },
  { name: 'Database Management (DBMS)', icon: '🗄️' },
  { name: 'Computer Networks', icon: '🌐' },
  { name: 'Object-Oriented Programming', icon: '🎯' },
  { name: 'System Design', icon: '🏗️' },
  { name: 'Data Structures', icon: '📊' },
  { name: 'Algorithms', icon: '⚡' },
  { name: 'Software Engineering', icon: '💻' },
];

export const TopicQuizGenerator = ({ onBack }: TopicQuizGeneratorProps) => {
  const { toast } = useToast();
  
  // Form state
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  
  // Quiz state
  const [generating, setGenerating] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [started, setStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0, percentage: 0 });

  const generateQuiz = async () => {
    if (!topic.trim()) {
      toast({
        title: 'Topic required',
        description: 'Please enter a topic to generate quiz',
        variant: 'destructive'
      });
      return;
    }

    setGenerating(true);
    try {
      const token = localStorage.getItem('skilltwin_token');
      const response = await fetch('http://localhost:3001/api/quizzes/generate-topic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          topic: topic.trim(),
          difficulty,
          numQuestions
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setQuiz(data.data);
        toast({
          title: 'Quiz generated!',
          description: `${numQuestions} questions on ${topic} are ready.`
        });
      } else {
        throw new Error(data.message);
      }
    } catch (error: any) {
      console.error('Error generating quiz:', error);
      toast({
        title: 'Failed to generate quiz',
        description: error.message || 'Please try again',
        variant: 'destructive'
      });
    } finally {
      setGenerating(false);
    }
  };

  const startQuiz = () => {
    setStarted(true);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setCompleted(false);
  };

  const handleAnswerSelect = (answer: string) => {
    if (showExplanation) return;
    setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: answer });
  };

  const submitAnswer = () => {
    setShowExplanation(true);
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < (quiz?.questions.length || 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setShowExplanation(false);
    } else {
      completeQuiz();
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setShowExplanation(false);
    }
  };

  const completeQuiz = () => {
    if (!quiz) return;

    let correct = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) {
        correct++;
      }
    });

    const percentage = Math.round((correct / quiz.questions.length) * 100);
    setScore({ correct, total: quiz.questions.length, percentage });
    setCompleted(true);
  };

  const retakeQuiz = () => {
    setStarted(false);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setCompleted(false);
  };

  const generateNewQuiz = () => {
    setQuiz(null);
    setStarted(false);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setCompleted(false);
  };

  const currentQuestion = quiz?.questions[currentQuestionIndex];
  const selectedAnswer = selectedAnswers[currentQuestionIndex];
  const isCorrect = selectedAnswer === currentQuestion?.correctAnswer;
  const progress = quiz ? ((currentQuestionIndex + 1) / quiz.questions.length) * 100 : 0;

  // Quiz Results View
  if (completed && quiz) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Placement Prep
        </Button>

        <Card>
          <CardHeader className="text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              {score.percentage >= 70 ? (
                <Trophy className="w-10 h-10 text-primary" />
              ) : (
                <Target className="w-10 h-10 text-muted-foreground" />
              )}
            </div>
            <div>
              <CardTitle className="text-3xl">Quiz Completed!</CardTitle>
              <CardDescription className="text-lg mt-2">{quiz.customTopic}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Score Display */}
            <div className="text-center space-y-2">
              <div className="text-6xl font-bold text-primary">{score.percentage}%</div>
              <p className="text-muted-foreground">
                {score.correct} out of {score.total} correct
              </p>
            </div>

            {/* Performance Message */}
            <div className={cn(
              "p-4 rounded-lg text-center",
              score.percentage >= 70 ? "bg-ready/10 text-ready" : "bg-warning/10 text-warning"
            )}>
              <p className="font-semibold">
                {score.percentage >= 90 ? "🌟 Excellent! You've mastered this topic!" :
                 score.percentage >= 70 ? "✅ Great job! Keep practicing to master it!" :
                 score.percentage >= 50 ? "📚 Good effort! Review the concepts and try again." :
                 "💪 Keep learning! Practice makes perfect."}
              </p>
            </div>

            {/* Question Review */}
            <div className="space-y-3">
              <h3 className="font-semibold text-lg">Review Your Answers</h3>
              <div className="space-y-2">
                {quiz.questions.map((q, idx) => {
                  const userAnswer = selectedAnswers[idx];
                  const correct = userAnswer === q.correctAnswer;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "p-3 rounded-lg border-2",
                        correct ? "border-ready/50 bg-ready/5" : "border-warning/50 bg-warning/5"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        {correct ? (
                          <CheckCircle className="w-5 h-5 text-ready shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 text-sm">
                          <p className="font-medium text-foreground">Q{idx + 1}: {q.question}</p>
                          {!correct && (
                            <div className="mt-2 space-y-1">
                              <p className="text-warning">Your answer: {userAnswer || 'Not answered'}</p>
                              <p className="text-ready">Correct answer: {q.correctAnswer}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4 pt-4">
              <Button variant="outline" onClick={retakeQuiz} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                Retake Quiz
              </Button>
              <Button onClick={generateNewQuiz} className="gap-2">
                <Sparkles className="w-4 h-4" />
                New Topic
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Quiz Taking View
  if (started && quiz && currentQuestion) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={onBack} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Exit Quiz
          </Button>
          <Badge variant="outline" className="gap-2">
            <Clock className="w-4 h-4" />
            Question {currentQuestionIndex + 1} of {quiz.questions.length}
          </Badge>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge>{currentQuestion.difficulty}</Badge>
              <Badge variant="outline">{currentQuestion.points} points</Badge>
            </div>
            <CardTitle className="text-xl mt-4">{currentQuestion.question}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const optionLetter = String.fromCharCode(65 + idx);
                const isSelected = selectedAnswer === option.text;
                const isCorrectOption = option.text === currentQuestion.correctAnswer;
                
                let optionStyle = "border-2 border-border hover:border-primary/50";
                if (showExplanation) {
                  if (isCorrectOption) {
                    optionStyle = "border-2 border-ready bg-ready/10";
                  } else if (isSelected && !isCorrectOption) {
                    optionStyle = "border-2 border-warning bg-warning/10";
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswerSelect(option.text)}
                    disabled={showExplanation}
                    className={cn(
                      "w-full p-4 rounded-lg text-left transition-all",
                      optionStyle,
                      isSelected && !showExplanation && "border-primary bg-primary/5"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center font-semibold shrink-0",
                        isSelected && !showExplanation ? "bg-primary text-primary-foreground" :
                        showExplanation && isCorrectOption ? "bg-ready text-white" :
                        showExplanation && isSelected ? "bg-warning text-white" :
                        "bg-muted text-muted-foreground"
                      )}>
                        {optionLetter}
                      </div>
                      <span className="flex-1 pt-1">{option.text}</span>
                      {showExplanation && isCorrectOption && (
                        <CheckCircle className="w-5 h-5 text-ready shrink-0 mt-1" />
                      )}
                      {showExplanation && isSelected && !isCorrectOption && (
                        <XCircle className="w-5 h-5 text-warning shrink-0 mt-1" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Explanation */}
            {showExplanation && (
              <div className={cn(
                "p-4 rounded-lg",
                isCorrect ? "bg-ready/10 border-2 border-ready/50" : "bg-warning/10 border-2 border-warning/50"
              )}>
                <div className="flex items-start gap-3">
                  {isCorrect ? (
                    <CheckCircle className="w-5 h-5 text-ready shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-2">
                    <p className="font-semibold">
                      {isCorrect ? "Correct!" : "Incorrect"}
                    </p>
                    <p className="text-sm">{currentQuestion.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                onClick={previousQuestion}
                disabled={currentQuestionIndex === 0}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>

              {!showExplanation ? (
                <Button
                  onClick={submitAnswer}
                  disabled={!selectedAnswer}
                  className="gap-2"
                >
                  Submit Answer
                  <CheckCircle className="w-4 h-4" />
                </Button>
              ) : (
                <Button onClick={nextQuestion} className="gap-2">
                  {currentQuestionIndex === quiz.questions.length - 1 ? (
                    <>
                      Finish Quiz
                      <Trophy className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Next Question
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Quiz Setup View
  if (quiz && !started) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        <Button variant="ghost" onClick={generateNewQuiz} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Change Topic
        </Button>

        <Card>
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Brain className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">{quiz.title}</CardTitle>
            <CardDescription>{quiz.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-foreground">{quiz.questions.length}</p>
                <p className="text-sm text-muted-foreground">Questions</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-foreground capitalize">{difficulty}</p>
                <p className="text-sm text-muted-foreground">Difficulty</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-foreground">{quiz.questions.length * 2}</p>
                <p className="text-sm text-muted-foreground">Min. Est.</p>
              </div>
            </div>

            <Button onClick={startQuiz} className="w-full gap-2" size="lg">
              <Zap className="w-5 h-5" />
              Start Quiz
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Topic Selection View
  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <Button variant="ghost" onClick={onBack} className="gap-2">
        <ArrowLeft className="w-4 h-4" />
        Back to Placement Prep
      </Button>

      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-purple-500" />
          Topic Revision Quiz
        </h1>
        <p className="text-muted-foreground">
          Generate AI-powered quizzes on any CS topic for placement preparation
        </p>
      </div>

      {/* Quiz Generator Form */}
      <Card>
        <CardHeader>
          <CardTitle>Generate Your Quiz</CardTitle>
          <CardDescription>Choose a topic and customize your quiz settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="topic">Topic</Label>
            <Input
              id="topic"
              placeholder="e.g., Operating Systems, DBMS, Computer Networks..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="difficulty">Difficulty</Label>
              <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
                <SelectTrigger id="difficulty">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy - Basics</SelectItem>
                  <SelectItem value="medium">Medium - Interview Level</SelectItem>
                  <SelectItem value="hard">Hard - Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="questions">Number of Questions</Label>
              <Select value={numQuestions.toString()} onValueChange={(v) => setNumQuestions(parseInt(v))}>
                <SelectTrigger id="questions">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[3, 5, 10, 15, 20].map(num => (
                    <SelectItem key={num} value={num.toString()}>
                      {num} questions
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={generateQuiz}
            disabled={generating}
            className="w-full gap-2"
            size="lg"
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Quiz...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Quiz
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Popular Topics */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Popular Topics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {POPULAR_TOPICS.map((t) => (
            <button
              key={t.name}
              onClick={() => setTopic(t.name)}
              className="p-3 rounded-lg border-2 border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-left"
            >
              <div className="text-2xl mb-1">{t.icon}</div>
              <div className="text-sm font-medium text-foreground">{t.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
