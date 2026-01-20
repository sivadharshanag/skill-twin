import { useState, useEffect, useCallback, useRef } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { useNavigate } from 'react-router-dom';
import { Brain, Clock, Code2, Lightbulb, ArrowRight, ArrowLeft, CheckCircle, Loader2, Sparkles, Trash2, Save } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useToast } from '../hooks/use-toast';
import { cognitiveApi, type Problem, type ThoughtCapture, type SessionResult } from '../lib/cognitiveApi';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup'; // Configure Monaco

// ===== CONSTANTS (no more hardcoding) =====
const CONSTANTS = {
  PROBLEM_LIMIT: 20,
  EDITOR_HEIGHT: '500px',
  AUTO_SAVE_INTERVAL: 30000, // 30 seconds
  SESSION_TIMEOUT: 3600000, // 1 hour
  
  APPROACH_TYPES: [
    { value: 'iterative', label: 'Iterative' },
    { value: 'recursive', label: 'Recursive' },
    { value: 'greedy', label: 'Greedy' },
    { value: 'dynamic-programming', label: 'Dynamic Programming' },
    { value: 'divide-conquer', label: 'Divide and Conquer' },
    { value: 'backtracking', label: 'Backtracking' },
    { value: 'other', label: 'Other' }
  ],
  
  LANGUAGES: [
    { value: 'javascript', label: 'JavaScript', monaco: 'javascript' },
    { value: 'python', label: 'Python', monaco: 'python' },
    { value: 'java', label: 'Java', monaco: 'java' },
    { value: 'cpp', label: 'C++', monaco: 'cpp' },
    { value: 'c', label: 'C', monaco: 'c' }
  ],
  
  DIFFICULTY_FILTERS: [
    { value: '', label: 'All' },
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' }
  ],
  
  PHASE_MESSAGES: {
    select: 'Select a problem to begin',
    think: 'Capture your thought process',
    code: 'Implement your solution',
    results: 'Review your alignment'
  },
  
  SEVERITY_COLORS: {
    high: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300',
    low: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
  }
};

type SessionPhase = 'select' | 'think' | 'code' | 'results';

// ===== CODE TEMPLATES =====
const getCodeTemplate = (lang: string, title: string): string => {
  const templates: Record<string, string> = {
    javascript: `// ${title}\n\nfunction solution() {\n  // Your code here\n  \n}\n\n// Test cases\nconsole.log(solution());`,
    python: `# ${title}\n\ndef solution():\n    # Your code here\n    pass\n\n# Test cases\nprint(solution())`,
    java: `// ${title}\n\npublic class Solution {\n    public static void main(String[] args) {\n        // Your code here\n        \n    }\n}`,
    cpp: `// ${title}\n\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Your code here\n    \n    return 0;\n}`,
    c: `// ${title}\n\n#include <stdio.h>\n\nint main() {\n    // Your code here\n    \n    return 0;\n}`
  };
  return templates[lang] || templates.javascript;
};

// ===== UTILITY FUNCTIONS =====
const getDifficultyColor = (difficulty: string): string => {
  const colors: Record<string, string> = {
    easy: 'text-green-600 bg-green-100 dark:bg-green-950',
    medium: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-950',
    hard: 'text-red-600 bg-red-100 dark:bg-red-950'
  };
  return colors[difficulty] || 'text-gray-600 bg-gray-100 dark:bg-gray-950';
};

// ===== LOCAL STORAGE KEY =====
const getStorageKey = (userId: string) => `cognitive_session_${userId}`;

export default function CognitivePractice() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  
  // Session state
  const [phase, setPhase] = useState<SessionPhase>('select');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [timerMode, setTimerMode] = useState<boolean>(false);
  const [timerDuration, setTimerDuration] = useState<number>(30); // minutes
  
  // Problem selection
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  
  // Thought capture
  const [explanation, setExplanation] = useState('');
  const [approachType, setApproachType] = useState<ThoughtCapture['approachType']>('iterative');
  const [thinkingStartTime, setThinkingStartTime] = useState<number>(0);
  
  // Code implementation
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<'javascript' | 'python' | 'java' | 'cpp' | 'c'>('javascript');
  const [codingStartTime, setCodingStartTime] = useState<number>(0);
  const [editorChanges, setEditorChanges] = useState(0);
  const [majorRewrites, setMajorRewrites] = useState(0);
  const [previousCode, setPreviousCode] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Results
  const [results, setResults] = useState<SessionResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ===== LOAD PROBLEMS =====
  useEffect(() => {
    loadProblems();
  }, [difficultyFilter]);

  // ===== REAL-TIME TIMER =====
  useEffect(() => {
    if (phase === 'code' && codingStartTime > 0) {
      timerRef.current = setInterval(() => {
        setElapsedTime(Math.floor((performance.now() - codingStartTime) / 1000));
      }, 1000);
      
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [phase, codingStartTime]);

  // ===== AUTO-SAVE =====
  useEffect(() => {
    if (phase === 'think' || phase === 'code') {
      autoSaveRef.current = setInterval(() => {
        saveToLocalStorage();
      }, CONSTANTS.AUTO_SAVE_INTERVAL);
      
      return () => {
        if (autoSaveRef.current) clearInterval(autoSaveRef.current);
      };
    }
  }, [phase, explanation, code]);

  // ===== DETECT MAJOR REWRITES =====
  useEffect(() => {
    if (code && previousCode && phase === 'code') {
      const similarity = calculateSimilarity(previousCode, code);
      if (similarity < 0.5 && code.length > 50) {
        setMajorRewrites(prev => prev + 1);
      }
      setPreviousCode(code);
    }
  }, [code]);

  const calculateSimilarity = (str1: string, str2: string): number => {
    const len1 = str1.length;
    const len2 = str2.length;
    if (len1 === 0 || len2 === 0) return 0;
    
    let matches = 0;
    const minLen = Math.min(len1, len2);
    for (let i = 0; i < minLen; i++) {
      if (str1[i] === str2[i]) matches++;
    }
    return matches / Math.max(len1, len2);
  };

  const saveToLocalStorage = () => {
    try {
      const data = {
        phase,
        sessionId,
        selectedProblem,
        explanation,
        approachType,
        code,
        language,
        timerMode,
        timerDuration,
        timestamp: Date.now()
      };
      localStorage.setItem('cognitive_session_draft', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to auto-save:', error);
    }
  };

  const loadFromLocalStorage = () => {
    try {
      const saved = localStorage.getItem('cognitive_session_draft');
      if (saved) {
        const data = JSON.parse(saved);
        const age = Date.now() - data.timestamp;
        
        if (age < CONSTANTS.SESSION_TIMEOUT) {
          toast({
            title: "Draft Found",
            description: "Would you like to restore your previous session?",
            action: (
              <Button size="sm" onClick={() => {
                setPhase(data.phase);
                setSessionId(data.sessionId);
                setSelectedProblem(data.selectedProblem);
                setExplanation(data.explanation || '');
                setApproachType(data.approachType || 'iterative');
                setCode(data.code || '');
                setLanguage(data.language || 'javascript');
                setTimerMode(data.timerMode || false);
                setTimerDuration(data.timerDuration || 30);
                toast({ title: "Draft restored!" });
              }}>
                Restore
              </Button>
            )
          });
        }
      }
    } catch (error) {
      console.error('Failed to load draft:', error);
    }
  };

  const loadProblems = async () => {
    try {
      setLoadingProblems(true);
      const data = await cognitiveApi.getProblems({ 
        difficulty: difficultyFilter || undefined,
        limit: CONSTANTS.PROBLEM_LIMIT
      });
      setProblems(data.problems);
    } catch (error) {
      console.error('Failed to load problems:', error);
      toast({
        title: "Error",
        description: "Failed to load problems. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingProblems(false);
    }
  };

  const startSession = async (problem: Problem) => {
    try {
      const { sessionId: newSessionId } = await cognitiveApi.startSession(problem.id);
      setSessionId(newSessionId);
      setSelectedProblem(problem);
      setPhase('think');
      setThinkingStartTime(performance.now());
      
      toast({
        title: "Session Started",
        description: `Good luck with "${problem.title}"!`
      });
    } catch (error) {
      console.error('Failed to start session:', error);
      toast({
        title: "Error",
        description: "Failed to start session. Please try again.",
        variant: "destructive"
      });
    }
  };

  const submitThought = async () => {
    if (!sessionId) return;
    
    // Validation - only check explanation now
    if (!explanation.trim()) {
      toast({
        title: "Missing Information",
        description: "Please explain your approach before continuing.",
        variant: "destructive"
      });
      return;
    }

    try {
      const thinkingDuration = Math.round((performance.now() - thinkingStartTime) / 1000);
      
      const thoughtData: ThoughtCapture = {
        explanation: explanation.trim(),
        approachType,
        plannedSteps: [], // No longer required
        thinkingDuration,
        captureMethod: 'text'
      };
      
      await cognitiveApi.submitThought(sessionId, thoughtData);
      setPhase('code');
      setCodingStartTime(performance.now());
      setPreviousCode(getCodeTemplate(language, selectedProblem?.title || ''));
      setCode(getCodeTemplate(language, selectedProblem?.title || ''));
      
      toast({
        title: "Thought Captured",
        description: "Now implement your solution!"
      });
    } catch (error) {
      console.error('Failed to submit thought:', error);
      toast({
        title: "Error",
        description: "Failed to submit thought. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Skip Think phase - for advanced users who want to jump straight to coding
  const skipThink = async () => {
    if (!sessionId) return;
    
    try {
      const thoughtData: ThoughtCapture = {
        explanation: "Skipped planning phase",
        approachType: 'other',
        plannedSteps: [],
        thinkingDuration: 0,
        captureMethod: 'text'
      };
      
      await cognitiveApi.submitThought(sessionId, thoughtData);
      setPhase('code');
      setCodingStartTime(performance.now());
      setPreviousCode(getCodeTemplate(language, selectedProblem?.title || ''));
      setCode(getCodeTemplate(language, selectedProblem?.title || ''));
      
      toast({
        title: "Skipped to Code",
        description: "You won't get planning feedback, but your code will still be analyzed."
      });
    } catch (error) {
      console.error('Failed to skip think:', error);
      toast({
        title: "Error",
        description: "Failed to proceed. Please try again.",
        variant: "destructive"
      });
    }
  };

  const submitCode = async () => {
    if (!sessionId || !code.trim()) {
      toast({
        title: "Missing Code",
        description: "Please write your code before submitting.",
        variant: "destructive"
      });
      return;
    }

    try {
      setSubmitting(true);
      const codingDuration = Math.round((performance.now() - codingStartTime) / 1000);
      
      const codeData = {
        code: code.trim(),
        language,
        codingDuration,
        numberOfEdits: editorChanges,
        majorRewrites
      };
      
      const result = await cognitiveApi.submitCode(sessionId, codeData);
      
      // Map backend response to frontend format
      const mappedResult = {
        ...result,
        overallScore: result.alignmentScore || 0,
        planningScore: result.analysis?.scores?.approachAlignment || 0,
        executionScore: result.analysis?.scores?.codeQuality || 0,
        consistencyScore: result.analysis?.scores?.stepConsistency || 0,
        drifts: result.analysis?.drifts || [],
        strengths: result.analysis?.strengths || [],
        improvementAreas: result.skillTwinUpdates?.improvementAreas || result.analysis?.weaknesses || [],
        recommendations: result.analysis?.recommendations?.map((r: any) => r.suggestion || r) || []
      };
      
      setResults(mappedResult as any);
      setPhase('results');
      
      // Clear draft
      localStorage.removeItem('cognitive_session_draft');
      
      toast({
        title: "Analysis Complete!",
        description: `Your alignment score is ${mappedResult.overallScore}/100`
      });
    } catch (error: any) {
      console.error('Failed to submit code:', error);
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze code. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const resetSession = () => {
    setPhase('select');
    setSessionId(null);
    setSelectedProblem(null);
    setExplanation('');
    setApproachType('iterative');
    setCode('');
    setEditorChanges(0);
    setMajorRewrites(0);
    setResults(null);
    setElapsedTime(0);
    setTimerMode(false);
    localStorage.removeItem('cognitive_session_draft');
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
              <h1 className="text-2xl font-bold">Alignment Session</h1>
              <p className="text-sm text-muted-foreground">
                {CONSTANTS.PHASE_MESSAGES[phase]}
              </p>
            </div>
          </div>
          
          {/* Phase indicator */}
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              phase === 'think' || phase === 'code' || phase === 'results' 
                ? 'bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300' 
                : 'bg-muted text-muted-foreground'
            }`}>
              <Lightbulb className="w-4 h-4" />
              <span className="text-sm font-medium">Think</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              phase === 'code' || phase === 'results' 
                ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300' 
                : 'bg-muted text-muted-foreground'
            }`}>
              <Code2 className="w-4 h-4" />
              <span className="text-sm font-medium">Code</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              phase === 'results' 
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300' 
                : 'bg-muted text-muted-foreground'
            }`}>
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">Analyze</span>
            </div>
          </div>
        </div>

        {/* Phase: Select Problem */}
        {phase === 'select' && (
          <div className="space-y-6">
            {/* Timer Mode Toggle */}
            <div className="card-surface p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="font-semibold">Interview Mode (Timed)</h3>
                    <p className="text-sm text-muted-foreground">
                      Practice with a countdown timer - simulates interview pressure
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {timerMode && (
                    <select
                      value={timerDuration}
                      onChange={(e) => setTimerDuration(Number(e.target.value))}
                      className="p-2 rounded border bg-background focus:ring-2 focus:ring-primary text-sm"
                    >
                      <option value={15}>15 min</option>
                      <option value={30}>30 min</option>
                      <option value={45}>45 min</option>
                      <option value={60}>60 min</option>
                    </select>
                  )}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={timerMode}
                      onChange={(e) => setTimerMode(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-3">
              {CONSTANTS.DIFFICULTY_FILTERS.map(filter => (
                <Button 
                  key={filter.value}
                  variant={difficultyFilter === filter.value ? 'default' : 'outline'}
                  onClick={() => setDifficultyFilter(filter.value)}
                >
                  {filter.label}
                </Button>
              ))}
            </div>

            {/* Problem List */}
            {loadingProblems ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : problems.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No problems found for this difficulty.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {problems.map((problem) => (
                  <div 
                    key={problem.id}
                    className="card-surface p-6 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => startSession(problem)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{problem.title}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(problem.difficulty)}`}>
                            {problem.difficulty}
                          </span>
                          <span className="px-2 py-1 rounded text-xs bg-muted text-muted-foreground">
                            {problem.category}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{problem.description}</p>
                      </div>
                      <Button variant="ghost" className="ml-4">
                        Start
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Phase: Capture Thought */}
        {phase === 'think' && selectedProblem && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Problem context */}
            <div className="card-surface p-6">
              <h2 className="text-xl font-semibold mb-3">{selectedProblem.title}</h2>
              <p className="text-muted-foreground mb-4">{selectedProblem.description}</p>
              
              {selectedProblem.examples && selectedProblem.examples.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-medium">Examples:</h3>
                  {selectedProblem.examples.map((example, i) => (
                    <div key={i} className="bg-muted p-3 rounded text-sm font-mono">
                      <div><span className="text-muted-foreground">Input:</span> {example.input}</div>
                      <div><span className="text-muted-foreground">Output:</span> {example.output}</div>
                      {example.explanation && (
                        <div className="mt-1 text-xs text-muted-foreground">{example.explanation}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Thought capture form - SIMPLIFIED */}
            <div className="card-surface p-6 space-y-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-primary">
                  <Brain className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Plan Your Approach</h3>
                </div>
                <Button variant="outline" size="sm" onClick={saveToLocalStorage}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Draft
                </Button>
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  💡 <strong>Tip:</strong> Write how you'll solve this problem. This helps you think before coding and lets us check if you stick to your plan.
                </p>
              </div>

              {/* Explanation - Main field */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Explain your approach <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full min-h-[150px] p-3 rounded border bg-background resize-y focus:ring-2 focus:ring-primary"
                  placeholder="Describe your solution strategy. For example:&#10;&#10;- What algorithm will you use?&#10;- What data structures do you need?&#10;- What are the main steps?&#10;- Any edge cases to handle?"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Be specific - this will be compared to your actual code
                </p>
              </div>

              {/* Approach type */}
              <div>
                <label className="block text-sm font-medium mb-2">Approach Type</label>
                <select
                  value={approachType}
                  onChange={(e) => setApproachType(e.target.value as ThoughtCapture['approachType'])}
                  className="w-full p-2 rounded border bg-background focus:ring-2 focus:ring-primary"
                >
                  {CONSTANTS.APPROACH_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-between gap-3 pt-4 border-t">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={resetSession}>Cancel</Button>
                  <Button 
                    variant="ghost" 
                    onClick={skipThink}
                    className="text-muted-foreground"
                  >
                    Skip Planning (Advanced)
                  </Button>
                </div>
                <Button onClick={submitThought} className="gap-2">
                  Continue to Code
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Phase: Code Implementation */}
        {phase === 'code' && selectedProblem && (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Timer Mode Warning */}
            {timerMode && (
              <div className={`card-surface p-4 border-2 ${
                elapsedTime > timerDuration * 60 * 0.8 
                  ? 'border-red-500 bg-red-50 dark:bg-red-950/20' 
                  : 'border-amber-500 bg-amber-50 dark:bg-amber-950/20'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock className={`w-5 h-5 ${
                      elapsedTime > timerDuration * 60 * 0.8 
                        ? 'text-red-600 dark:text-red-400' 
                        : 'text-amber-600 dark:text-amber-400'
                    }`} />
                    <div>
                      <h3 className="font-semibold">Interview Mode Active</h3>
                      <p className="text-sm text-muted-foreground">
                        {elapsedTime > timerDuration * 60 
                          ? `⚠️ Time's up! Submit when ready.` 
                          : `Time remaining: ${formatTime(timerDuration * 60 - elapsedTime)}`
                        }
                      </p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">
                    {formatTime(elapsedTime)}
                  </div>
                </div>
              </div>
            )}

            {/* Problem reference */}
            <div className="card-surface p-4">
              <h3 className="font-semibold">{selectedProblem.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{selectedProblem.description}</p>
            </div>

            {/* Code editor */}
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold">Implement Your Solution</h3>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={saveToLocalStorage}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                  <select
                    value={language}
                    onChange={(e) => {
                      const newLang = e.target.value as typeof language;
                      setLanguage(newLang);
                      setCode(getCodeTemplate(newLang, selectedProblem.title));
                      setPreviousCode(getCodeTemplate(newLang, selectedProblem.title));
                    }}
                    className="p-2 rounded border bg-background focus:ring-2 focus:ring-primary"
                  >
                    {CONSTANTS.LANGUAGES.map(lang => (
                      <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border rounded overflow-hidden" style={{ height: CONSTANTS.EDITOR_HEIGHT }}>
                <Editor
                  height="100%"
                  language={CONSTANTS.LANGUAGES.find(l => l.value === language)?.monaco || 'javascript'}
                  value={code}
                  onChange={(value) => {
                    setCode(value || '');
                    setEditorChanges(prev => prev + 1);
                  }}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    formatOnPaste: true,
                    formatOnType: true
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{formatTime(elapsedTime)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{editorChanges} edits</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{majorRewrites} rewrites</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setPhase('think')}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Thought
                  </Button>
                  <Button onClick={submitCode} disabled={submitting} className="gap-2">
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        Submit & Analyze
                        <Sparkles className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Phase: Results */}
        {phase === 'results' && results && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Overall alignment score */}
            <div className="card-surface p-8 text-center">
              <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 mb-4">
                <div className="text-5xl font-bold text-white">{results.overallScore}</div>
              </div>
              <h2 className="text-2xl font-bold mb-2">Alignment Score</h2>
              <p className="text-muted-foreground">
                Measures how well your implementation matched your planned approach
              </p>
            </div>

            {/* Individual scores */}
            <div className="grid grid-cols-3 gap-4">
              <div className="card-surface p-6 text-center">
                <div className="text-3xl font-bold text-blue-600">{results.planningScore}</div>
                <div className="text-sm text-muted-foreground mt-1">Planning</div>
              </div>
              <div className="card-surface p-6 text-center">
                <div className="text-3xl font-bold text-green-600">{results.executionScore}</div>
                <div className="text-sm text-muted-foreground mt-1">Execution</div>
              </div>
              <div className="card-surface p-6 text-center">
                <div className="text-3xl font-bold text-purple-600">{results.consistencyScore}</div>
                <div className="text-sm text-muted-foreground mt-1">Consistency</div>
              </div>
            </div>

            {/* Drift analysis */}
            {results.drifts && results.drifts.length > 0 && (
              <div className="card-surface p-6">
                <h3 className="text-lg font-semibold mb-4">Identified Drifts</h3>
                <div className="space-y-3">
                  {results.drifts.map((drift, i) => (
                    <div key={i} className="p-4 bg-muted rounded">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{drift.type.replace('_', ' ').toUpperCase()}</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          CONSTANTS.SEVERITY_COLORS[drift.severity as keyof typeof CONSTANTS.SEVERITY_COLORS]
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
            {results.strengths && results.strengths.length > 0 && (
              <div className="card-surface p-6">
                <h3 className="text-lg font-semibold mb-4 text-green-600">Strengths</h3>
                <ul className="space-y-2">
                  {results.strengths.map((strength, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improvement areas */}
            {results.improvementAreas && results.improvementAreas.length > 0 && (
              <div className="card-surface p-6">
                <h3 className="text-lg font-semibold mb-4 text-yellow-600">Areas for Improvement</h3>
                <ul className="space-y-2">
                  {results.improvementAreas.map((area, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Lightbulb className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommendations */}
            {results.recommendations && results.recommendations.length > 0 && (
              <div className="card-surface p-6">
                <h3 className="text-lg font-semibold mb-4">Recommendations</h3>
                <ul className="space-y-2">
                  {results.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ArrowRight className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-center gap-4 pt-4">
              <Button variant="outline" onClick={() => navigate('/cognitive/history')}>
                View All Sessions
              </Button>
              <Button onClick={resetSession} className="gap-2">
                Start New Session
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Loading overlay for AI analysis */}
        {submitting && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background p-8 rounded-lg shadow-lg text-center">
              <Loader2 className="w-16 h-16 animate-spin text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Analyzing Your Code...</h3>
              <p className="text-muted-foreground">AI is comparing your thought process with implementation</p>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
