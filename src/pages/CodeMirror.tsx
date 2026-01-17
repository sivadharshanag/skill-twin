import { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Play, Pause, SkipForward, SkipBack, AlertTriangle, Zap, Eye, Code2, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { codeMirrorApi, type ExecutionTrace, type ExecutionStep } from '../lib/codeMirrorApi';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup'; // Configure Monaco

export default function CodeMirror() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<'javascript' | 'python' | 'java' | 'cpp' | 'c'>('javascript');
  const [trace, setTrace] = useState<ExecutionTrace | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1000); // ms per step
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && trace && currentStep < trace.totalSteps - 1) {
      interval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= trace.totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, playbackSpeed);
    }
    
    return () => clearInterval(interval);
  }, [isPlaying, currentStep, trace, playbackSpeed]);
  
  const startTrace = async () => {
    if (!code.trim()) {
      alert('Please enter code to trace');
      return;
    }
    
    try {
      setLoading(true);
      const result = await codeMirrorApi.traceExecution(code, language, sessionId || undefined);
      setTrace(result);
      setCurrentStep(0);
    } catch (error: any) {
      console.error('Failed to trace execution:', error);
      alert(error.message || 'Failed to trace execution');
    } finally {
      setLoading(false);
    }
  };
  
  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };
  
  const stepForward = () => {
    if (trace && currentStep < trace.totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  const stepBackward = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const resetTrace = () => {
    setCurrentStep(0);
    setIsPlaying(false);
  };
  
  const getCurrentStep = (): ExecutionStep | null => {
    if (!trace || !trace.executionSteps[currentStep]) return null;
    return trace.executionSteps[currentStep];
  };
  
  const getHighlightedLine = (): number | null => {
    const step = getCurrentStep();
    return step ? step.lineNumber : null;
  };
  
  return (
    <MainLayout>
      <div className="container mx-auto py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Eye className="w-8 h-8 text-primary" />
              Code Mirror
            </h1>
            <p className="text-muted-foreground mt-1">
              Visualize step-by-step execution and compare with your planned approach
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/cognitive/practice')}>
            Back to Practice
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Code Editor */}
          <div className="card-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5" />
                <h2 className="text-xl font-semibold">Your Code</h2>
              </div>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="px-3 py-1 border rounded"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
              </select>
            </div>
            
            <div className="border rounded overflow-hidden">
              <Editor
                height="400px"
                language={language}
                value={code}
                onChange={(value) => setCode(value || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  glyphMargin: true
                }}
              />
            </div>
            
            <Button 
              onClick={startTrace} 
              disabled={loading || !code.trim()}
              className="w-full gap-2"
            >
              {loading ? 'Tracing...' : 'Start Execution Trace'}
              <Play className="w-4 h-4" />
            </Button>
          </div>

          {/* Right: Execution Visualization */}
          <div className="card-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                <h2 className="text-xl font-semibold">Execution Flow</h2>
              </div>
              {trace && (
                <div className="text-sm text-muted-foreground">
                  Step {currentStep + 1} / {trace.totalSteps}
                </div>
              )}
            </div>
            
            {!trace ? (
              <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                Run code to see execution trace
              </div>
            ) : (
              <>
                {/* Playback Controls */}
                <div className="flex items-center gap-2 p-4 bg-muted rounded">
                  <Button size="sm" variant="outline" onClick={resetTrace}>
                    Reset
                  </Button>
                  <Button size="sm" variant="outline" onClick={stepBackward} disabled={currentStep === 0}>
                    <SkipBack className="w-4 h-4" />
                  </Button>
                  <Button size="sm" onClick={togglePlayback}>
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button size="sm" variant="outline" onClick={stepForward} disabled={currentStep >= trace.totalSteps - 1}>
                    <SkipForward className="w-4 h-4" />
                  </Button>
                  
                  <select
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                    className="ml-auto px-2 py-1 text-sm border rounded"
                  >
                    <option value={2000}>0.5x</option>
                    <option value={1000}>1x</option>
                    <option value={500}>2x</option>
                    <option value={250}>4x</option>
                  </select>
                </div>

                {/* Current Step Details */}
                {getCurrentStep() && (
                  <div className="space-y-4">
                    {/* Current Line Being Executed */}
                    <div className="p-5 bg-gradient-to-r from-blue-100 to-blue-50 dark:from-blue-950 dark:to-blue-900 border-2 border-blue-400 dark:border-blue-600 rounded-lg shadow-sm">
                      <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mb-3 flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full animate-pulse"></div>
                        Executing Line {getCurrentStep()!.lineNumber}
                      </div>
                      <div className="bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-md p-4">
                        <code className="text-base font-mono font-semibold text-gray-900 dark:text-gray-50">
                          {getCurrentStep()!.code}
                        </code>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="p-3 bg-muted rounded-lg">
                      <div className="flex justify-between text-xs text-muted-foreground mb-2">
                        <span>Progress</span>
                        <span>{Math.round((currentStep / (trace.totalSteps - 1)) * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${(currentStep / (trace.totalSteps - 1)) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    {/* Variable States */}
                    {getCurrentStep()!.variableStates.length > 0 && (
                      <div className="p-4 bg-green-50 dark:bg-green-950/30 border border-green-300 dark:border-green-700 rounded-lg">
                        <h3 className="text-sm font-bold mb-3 text-green-900 dark:text-green-100">📊 Variables</h3>
                        <div className="space-y-2">
                          {getCurrentStep()!.variableStates.map((v, i) => (
                            <div key={i} className="p-3 bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded">
                              <span className="text-primary font-bold">{v.name}</span>
                              <span className="text-gray-600 dark:text-gray-400"> = </span>
                              <span className="text-gray-900 dark:text-gray-50 font-semibold">{v.value}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">({v.type})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Call Stack */}
                    <div className="p-4 bg-purple-50 dark:bg-purple-950/30 border border-purple-300 dark:border-purple-700 rounded-lg">
                      <h3 className="text-sm font-bold mb-3 text-purple-900 dark:text-purple-100">📚 Call Stack</h3>
                      <div className="space-y-2">
                        {getCurrentStep()!.callStack.map((frame, i) => (
                          <div key={i} className="p-3 bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded flex items-center gap-2">
                            <span className="text-xs font-bold text-purple-600 dark:text-purple-400">#{i + 1}</span>
                            <span className="text-sm font-mono text-gray-900 dark:text-gray-50">{frame}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Analysis Results */}
        {trace && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Flow Alignment */}
            <div className="card-surface p-6 text-center">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <div className="text-3xl font-bold text-blue-600">{trace.alignment.flowAlignment}%</div>
              <div className="text-sm text-muted-foreground mt-1">Flow Alignment</div>
            </div>
            
            {/* Bugs Found */}
            <div className="card-surface p-6 text-center">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-red-600" />
              <div className="text-3xl font-bold text-red-600">{trace.insights.potentialBugs.length}</div>
              <div className="text-sm text-muted-foreground mt-1">Potential Bugs</div>
            </div>
            
            {/* Performance Issues */}
            <div className="card-surface p-6 text-center">
              <Zap className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
              <div className="text-3xl font-bold text-yellow-600">{trace.insights.performanceIssues.length}</div>
              <div className="text-sm text-muted-foreground mt-1">Performance Issues</div>
            </div>
          </div>
        )}

        {/* Insights */}
        {trace && trace.insights.potentialBugs.length > 0 && (
          <div className="card-surface p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Potential Issues
            </h2>
            <div className="space-y-3">
              {trace.insights.potentialBugs.map((bug, i) => (
                <div key={i} className="p-4 border-l-4 border-red-500 bg-red-50 dark:bg-red-950">
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-medium text-red-900 dark:text-red-100">{bug.type}</span>
                    <span className="text-sm text-muted-foreground">Line {bug.lineNumber}</span>
                  </div>
                  <p className="text-sm mb-2">{bug.description}</p>
                  <p className="text-sm text-green-700 dark:text-green-300">💡 {bug.suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
