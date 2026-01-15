import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Trophy,
  Star,
  TrendingUp,
  MessageCircle,
  Code,
  User,
  Rewind,
  FastForward
} from 'lucide-react';
import {
  getInterviewReplay,
  ReplayData,
  ReplayCommentary,
  InterviewExchange
} from '../lib/interviewApi';

const InterviewReplay: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  
  // State
  const [replay, setReplay] = useState<ReplayData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMoment, setCurrentMoment] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Load replay data
  useEffect(() => {
    const loadReplay = async () => {
      if (!sessionId) return;
      
      try {
        const data = await getInterviewReplay(sessionId);
        setReplay(data);
      } catch (error) {
        console.error('Failed to load replay:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadReplay();
  }, [sessionId]);
  
  // Playback control
  useEffect(() => {
    if (isPlaying && replay) {
      intervalRef.current = setInterval(() => {
        setCurrentMoment(prev => {
          if (prev >= replay.exchanges.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 3000 / playbackSpeed);
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, playbackSpeed, replay]);
  
  // Get current exchange and commentary
  const currentExchange = replay?.exchanges[currentMoment];
  const currentCommentary = replay?.commentary[currentMoment];
  
  // Verdict color
  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'strong-hire': return 'text-green-500';
      case 'hire': return 'text-green-400';
      case 'lean-hire': return 'text-yellow-500';
      case 'lean-no-hire': return 'text-orange-500';
      case 'no-hire': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };
  
  // Score color
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!replay) {
    return (
      <div className="container mx-auto p-6 text-center">
        <h1 className="text-2xl font-bold mb-4">Replay Not Found</h1>
        <Button onClick={() => navigate('/simulations')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Simulations
        </Button>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/simulations')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              🎬 Interview Replay Theater
            </h1>
            <p className="text-muted-foreground">
              {replay.company} • {replay.role}
            </p>
          </div>
        </div>
        
        <div className={`text-2xl font-bold ${getVerdictColor(replay.verdict)}`}>
          {replay.verdict.replace(/-/g, ' ').toUpperCase()}
        </div>
      </div>
      
      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Timeline */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-4 border rounded-lg">
            <h3 className="font-bold mb-4">Interview Timeline</h3>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {replay.exchanges.map((exchange, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentMoment(i)}
                  className={`w-full text-left p-3 rounded-lg transition-all ${
                    currentMoment === i
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium capitalize">
                      {exchange.type} Question
                    </span>
                    {exchange.evaluation && (
                      <span className={`text-xs font-bold ${
                        currentMoment === i ? '' : getScoreColor(exchange.evaluation.score)
                      }`}>
                        {exchange.evaluation.score}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs opacity-70 truncate mt-1">
                    {exchange.question.substring(0, 50)}...
                  </p>
                </button>
              ))}
            </div>
          </div>
          
          {/* Overall Score */}
          <div className="p-4 border rounded-lg text-center">
            <div className="text-4xl font-bold">{replay.overallScore}%</div>
            <div className="text-sm text-muted-foreground">Overall Score</div>
          </div>
        </div>
        
        {/* Center: Main View */}
        <div className="lg:col-span-2 space-y-4">
          {/* Playback Controls */}
          <div className="flex items-center justify-center gap-4 p-4 bg-muted rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentMoment(Math.max(0, currentMoment - 1))}
              disabled={currentMoment === 0}
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPlaybackSpeed(Math.max(0.5, playbackSpeed - 0.5))}
            >
              <Rewind className="w-4 h-4" />
            </Button>
            
            <Button
              onClick={() => setIsPlaying(!isPlaying)}
              className="w-12 h-12 rounded-full"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPlaybackSpeed(Math.min(3, playbackSpeed + 0.5))}
            >
              <FastForward className="w-4 h-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentMoment(Math.min(replay.exchanges.length - 1, currentMoment + 1))}
              disabled={currentMoment === replay.exchanges.length - 1}
            >
              <SkipForward className="w-4 h-4" />
            </Button>
            
            <span className="text-sm text-muted-foreground ml-4">
              {playbackSpeed}x speed
            </span>
          </div>
          
          {/* Progress Bar */}
          <div className="relative h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-primary transition-all"
              style={{ width: `${((currentMoment + 1) / replay.exchanges.length) * 100}%` }}
            />
          </div>
          
          {/* Current Exchange */}
          {currentExchange && (
            <div className="space-y-4">
              {/* AI Question */}
              <div className="p-6 border rounded-lg bg-muted">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold">Interviewer</span>
                      <span className="text-xs px-2 py-0.5 bg-primary/20 rounded-full capitalize">
                        {currentExchange.type}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">{currentExchange.question}</p>
                  </div>
                </div>
              </div>
              
              {/* User Answer */}
              <div className="p-6 border rounded-lg">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                    {currentExchange.type === 'coding' ? (
                      <Code className="w-5 h-5 text-green-500" />
                    ) : (
                      <MessageCircle className="w-5 h-5 text-green-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold">Your Answer</span>
                      {currentExchange.evaluation && (
                        <span className={`text-sm font-bold ${getScoreColor(currentExchange.evaluation.score)}`}>
                          {currentExchange.evaluation.score}%
                        </span>
                      )}
                    </div>
                    {currentExchange.code ? (
                      <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                        {currentExchange.code}
                      </pre>
                    ) : (
                      <p className="whitespace-pre-wrap">{currentExchange.answer}</p>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Evaluation */}
              {currentExchange.evaluation && (
                <div className="p-6 border rounded-lg bg-blue-50 dark:bg-blue-950/30">
                  <h4 className="font-bold mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                    AI Evaluation
                  </h4>
                  <p className="text-muted-foreground mb-4">
                    {currentExchange.evaluation.feedback}
                  </p>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    {currentExchange.evaluation.strengths.length > 0 && (
                      <div>
                        <h5 className="text-sm font-semibold text-green-600 mb-2">Strengths</h5>
                        <ul className="space-y-1">
                          {currentExchange.evaluation.strengths.map((s, i) => (
                            <li key={i} className="text-sm flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {currentExchange.evaluation.weaknesses.length > 0 && (
                      <div>
                        <h5 className="text-sm font-semibold text-orange-600 mb-2">To Improve</h5>
                        <ul className="space-y-1">
                          {currentExchange.evaluation.weaknesses.map((w, i) => (
                            <li key={i} className="text-sm flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5" />
                              {w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* AI Commentary */}
              {currentCommentary && (
                <div className="p-4 border-l-4 border-purple-500 bg-purple-50 dark:bg-purple-950/30 rounded-r-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-4 h-4 text-purple-500" />
                    <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">
                      AI Commentary
                    </span>
                  </div>
                  <p className="text-sm italic text-muted-foreground">
                    "{currentCommentary.commentary}"
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Summary Section */}
      {replay.summary && (
        <div className="grid md:grid-cols-3 gap-6 pt-6 border-t">
          {/* Strengths */}
          <div className="p-4 border rounded-lg">
            <h4 className="font-bold text-green-600 mb-3 flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Key Strengths
            </h4>
            <ul className="space-y-2">
              {replay.summary.strengths.map((s, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <Star className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
          
          {/* Weaknesses */}
          <div className="p-4 border rounded-lg">
            <h4 className="font-bold text-orange-600 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Areas to Improve
            </h4>
            <ul className="space-y-2">
              {replay.summary.weaknesses.map((w, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
          
          {/* Recommendations */}
          <div className="p-4 border rounded-lg">
            <h4 className="font-bold text-blue-600 mb-3 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Recommendations
            </h4>
            <ul className="space-y-2">
              {replay.summary.recommendations.map((r, i) => (
                <li key={i} className="text-sm">• {r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      
      {/* Action Buttons */}
      <div className="flex justify-center gap-4 pt-6">
        <Button onClick={() => navigate('/simulations/interview')} size="lg">
          <Play className="w-4 h-4 mr-2" />
          Try Another Interview
        </Button>
        <Button variant="outline" onClick={() => navigate('/simulations')} size="lg">
          Back to Simulations
        </Button>
      </div>
    </div>
  );
};

export default InterviewReplay;
