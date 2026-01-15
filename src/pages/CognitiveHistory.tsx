import { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Code2, TrendingUp, TrendingDown, Minus, Loader2, Eye } from 'lucide-react';
import { Button } from '../components/ui/button';
import { cognitiveApi, type SessionResult } from '../lib/cognitiveApi';

export default function CognitiveHistory() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'date' | 'score'>('date');
  const [selectedSession, setSelectedSession] = useState<SessionResult | null>(null);

  useEffect(() => {
    loadSessions();
  }, [sortBy]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await cognitiveApi.getSessions({ 
        sortBy: sortBy === 'date' ? 'createdAt' : 'overallScore',
        sortOrder: sortBy === 'date' ? 'desc' : 'desc',
        limit: 50 
      });
      setSessions(data.sessions);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100 dark:bg-green-950';
    if (score >= 60) return 'text-blue-600 bg-blue-100 dark:bg-blue-950';
    if (score >= 40) return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-950';
    return 'text-red-600 bg-red-100 dark:bg-red-950';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (current < previous) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-600" />;
  };

  return (
    <MainLayout>
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate('/cognitive')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Session History</h1>
              <p className="text-sm text-muted-foreground">
                Review your alignment sessions and track progress
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="p-2 rounded border bg-background"
            >
              <option value="date">Sort by Date</option>
              <option value="score">Sort by Score</option>
            </select>
            <Button onClick={() => navigate('/cognitive/practice')}>
              New Session
            </Button>
          </div>
        </div>

        {/* Session list */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No sessions yet</h3>
            <p className="text-muted-foreground mb-6">
              Start your first alignment session to begin tracking your progress
            </p>
            <Button onClick={() => navigate('/cognitive/practice')}>
              Start First Session
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {sessions.map((session, index) => {
              const previousSession = sessions[index + 1];
              return (
                <div 
                  key={session.sessionId}
                  className="card-surface p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{session.problemTitle}</h3>
                        <div className={`px-3 py-1 rounded-full text-sm font-bold ${getScoreColor(session.overallScore)}`}>
                          {session.overallScore}
                        </div>
                        {previousSession && getTrendIcon(session.overallScore, previousSession.overallScore)}
                      </div>
                      
                      <div className="flex items-center gap-6 text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(session.completedAt || session.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Code2 className="w-4 h-4" />
                          <span>{session.language?.toUpperCase()}</span>
                        </div>
                        {session.codingDuration && (
                          <div>
                            Duration: {formatDuration(session.codingDuration + (session.thinkingDuration || 0))}
                          </div>
                        )}
                      </div>

                      {/* Score breakdown */}
                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">Planning</div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-blue-500"
                                style={{ width: `${session.planningScore}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">{session.planningScore}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">Execution</div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-green-500"
                                style={{ width: `${session.executionScore}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">{session.executionScore}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">Consistency</div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-purple-500"
                                style={{ width: `${session.consistencyScore}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">{session.consistencyScore}</span>
                          </div>
                        </div>
                      </div>

                      {/* Quick insights */}
                      {session.strengths && session.strengths.length > 0 && (
                        <div className="flex items-start gap-2 text-sm">
                          <span className="text-green-600 font-medium">Strength:</span>
                          <span className="text-muted-foreground">{session.strengths[0]}</span>
                        </div>
                      )}
                      {session.improvementAreas && session.improvementAreas.length > 0 && (
                        <div className="flex items-start gap-2 text-sm mt-1">
                          <span className="text-yellow-600 font-medium">Focus:</span>
                          <span className="text-muted-foreground">{session.improvementAreas[0]}</span>
                        </div>
                      )}
                    </div>

                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setSelectedSession(session)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Session detail modal */}
        {selectedSession && (
          <div 
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedSession(null)}
          >
            <div 
              className="bg-background rounded-lg max-w-3xl w-full max-h-[80vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">{selectedSession.problemTitle}</h2>
                <Button variant="ghost" onClick={() => setSelectedSession(null)}>
                  ✕
                </Button>
              </div>

              {/* Scores */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">{selectedSession.overallScore}</div>
                  <div className="text-sm text-muted-foreground">Overall</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{selectedSession.planningScore}</div>
                  <div className="text-sm text-muted-foreground">Planning</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{selectedSession.executionScore}</div>
                  <div className="text-sm text-muted-foreground">Execution</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">{selectedSession.consistencyScore}</div>
                  <div className="text-sm text-muted-foreground">Consistency</div>
                </div>
              </div>

              {/* Drifts */}
              {selectedSession.drifts && selectedSession.drifts.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-3">Identified Drifts</h3>
                  <div className="space-y-2">
                    {selectedSession.drifts.map((drift, i) => (
                      <div key={i} className="p-3 bg-muted rounded">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{drift.type.replace('_', ' ').toUpperCase()}</span>
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            drift.severity === 'high' ? 'bg-red-100 text-red-700' :
                            drift.severity === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {drift.severity}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{drift.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strengths */}
              {selectedSession.strengths && selectedSession.strengths.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-3 text-green-600">Strengths</h3>
                  <ul className="space-y-1">
                    {selectedSession.strengths.map((strength, i) => (
                      <li key={i} className="text-sm">• {strength}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Improvement areas */}
              {selectedSession.improvementAreas && selectedSession.improvementAreas.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-3 text-yellow-600">Areas for Improvement</h3>
                  <ul className="space-y-1">
                    {selectedSession.improvementAreas.map((area, i) => (
                      <li key={i} className="text-sm">• {area}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendations */}
              {selectedSession.recommendations && selectedSession.recommendations.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Recommendations</h3>
                  <ul className="space-y-1">
                    {selectedSession.recommendations.map((rec, i) => (
                      <li key={i} className="text-sm">• {rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
