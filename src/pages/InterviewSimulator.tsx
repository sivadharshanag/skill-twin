import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup'; // Configure Monaco
import { Button } from '../components/ui/button';
import {
  Play,
  Pause,
  Send,
  MessageCircle,
  Code,
  Building2,
  User,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  History,
  ArrowLeft,
  Loader2,
  Trophy,
  Star,
  TrendingUp,
  Mic,
  MicOff,
  AlertCircle
} from 'lucide-react';
import {
  startInterview,
  submitAnswer,
  completeInterview,
  getCompanies,
  CompanyConfig,
  InterviewQuestion,
  AnswerEvaluation,
  StartInterviewResponse,
  CompleteResponse
} from '../lib/interviewApi';

// Lazy load 3D component
const AIOrb3D = React.lazy(() => import('../components/shared/AIOrb3D'));

type AIState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'evaluating' | 'positive' | 'negative';

interface Message {
  role: 'ai' | 'user';
  content: string;
  type?: 'question' | 'answer' | 'feedback' | 'greeting';
  evaluation?: AnswerEvaluation;
  timestamp: Date;
}

// Company logos/icons
const COMPANY_ICONS: Record<string, string> = {
  'Google': '🔍',
  'Meta': '🌐',
  'Amazon': '📦',
  'Startup': '🚀',
  'Generic Tech': '💼'
};

// Verdict display config
const VERDICT_CONFIG: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  'strong-hire': { color: 'text-green-500', icon: <Trophy className="w-6 h-6" />, label: 'Strong Hire!' },
  'hire': { color: 'text-green-400', icon: <CheckCircle2 className="w-6 h-6" />, label: 'Hire' },
  'lean-hire': { color: 'text-yellow-500', icon: <TrendingUp className="w-6 h-6" />, label: 'Lean Hire' },
  'lean-no-hire': { color: 'text-orange-500', icon: <AlertTriangle className="w-6 h-6" />, label: 'Lean No Hire' },
  'no-hire': { color: 'text-red-500', icon: <XCircle className="w-6 h-6" />, label: 'No Hire' }
};

const InterviewSimulator: React.FC = () => {
  const navigate = useNavigate();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const answerStartRef = useRef<number>(0);
  
  // State
  const [phase, setPhase] = useState<'setup' | 'interview' | 'complete'>('setup');
  const [companies, setCompanies] = useState<CompanyConfig[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('Generic Tech');
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'entry' | 'mid' | 'senior'>('entry');
  const [interviewType, setInterviewType] = useState('full-loop');
  
  // Interview state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);
  const [answer, setAnswer] = useState('');
  const [code, setCode] = useState('');
  const [currentRound, setCurrentRound] = useState(1);
  const [totalRounds, setTotalRounds] = useState(4);
  const [interviewerName, setInterviewerName] = useState('Alex');
  
  // AI state
  const [aiState, setAiState] = useState<AIState>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  
  // Results
  const [results, setResults] = useState<CompleteResponse | null>(null);
  
  // Voice recording
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [speakingDuration, setSpeakingDuration] = useState(0);
  const [manualStop, setManualStop] = useState(false);
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [audioLevel, setAudioLevel] = useState(0);
  const speakingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const recognitionRef = useRef<any>(null);
  const isRecordingRef = useRef(false);
  const manualStopRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  
  // Check microphone permission
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as PermissionName })
        .then(permissionStatus => {
          setMicPermission(permissionStatus.state as any);
          console.log('Microphone permission:', permissionStatus.state);
          
          permissionStatus.onchange = () => {
            setMicPermission(permissionStatus.state as any);
            console.log('Microphone permission changed:', permissionStatus.state);
          };
        })
        .catch(err => console.log('Permission query not supported:', err));
    }
  }, []);
  
  // Check speech recognition support
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setSpeechSupported(true);
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event: any) => {
        console.log('Speech recognition result received');
        let finalTranscript = '';
        
        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          }
        }
        
        // Get all text including interim
        const allTranscript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join(' ');
        
        console.log('Transcript:', allTranscript);
        console.log('Setting liveTranscript and answer state...');
        setLiveTranscript(allTranscript);
        setAnswer(allTranscript);
        console.log('State updated');
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        
        // Handle specific errors
        if (event.error === 'not-allowed') {
          alert('Microphone access denied! Please allow microphone permissions in your browser settings.');
          setIsRecording(false);
          isRecordingRef.current = false;
          setMicPermission('denied');
          if (speakingTimerRef.current) {
            clearInterval(speakingTimerRef.current);
          }
          return;
        }
        
        if (event.error === 'no-speech') {
          console.log('No speech detected - microphone might not be working. Check if microphone is selected and unmuted.');
          // Don't stop, let it auto-restart
          return;
        }
        
        if (event.error === 'audio-capture') {
          alert('No microphone found! Please connect a microphone and try again.');
          setIsRecording(false);
          isRecordingRef.current = false;
          if (speakingTimerRef.current) {
            clearInterval(speakingTimerRef.current);
          }
          return;
        }
        
        // For other errors, stop recording
        setIsRecording(false);
        isRecordingRef.current = false;
        if (speakingTimerRef.current) {
          clearInterval(speakingTimerRef.current);
        }
      };
      
      recognitionRef.current.onstart = () => {
        console.log('Speech recognition started');
      };
      
      recognitionRef.current.onend = () => {
        console.log('Speech recognition ended. Manual stop:', manualStopRef.current, 'Is recording:', isRecordingRef.current);
        
        // Auto-restart if not manually stopped (fixes 8-second cutoff)
        if (!manualStopRef.current && isRecordingRef.current) {
          console.log('Auto-restarting speech recognition...');
          setTimeout(() => {
            if (isRecordingRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
                console.log('Successfully restarted');
              } catch (error) {
                console.error('Failed to restart recognition:', error);
                setIsRecording(false);
                isRecordingRef.current = false;
                setAiState('listening');
                if (speakingTimerRef.current) {
                  clearInterval(speakingTimerRef.current);
                }
              }
            }
          }, 100);
        } else {
          console.log('Ending speech recognition (manual stop)');
          setIsRecording(false);
          isRecordingRef.current = false;
          setAiState('listening');
          if (speakingTimerRef.current) {
            clearInterval(speakingTimerRef.current);
          }
        }
      };
    }
  }, []);
  
  // Toggle voice recording
  const toggleRecording = () => {
    console.log('toggleRecording called. speechSupported:', speechSupported, 'recognitionRef:', !!recognitionRef.current);
    if (!speechSupported || !recognitionRef.current) {
      console.log('Cannot toggle - no speech support or recognition');
      return;
    }
    
    if (isRecording) {
      console.log('User manually stopping recording');
      setManualStop(true);
      manualStopRef.current = true;
      recognitionRef.current.stop();
      setIsRecording(false);
      isRecordingRef.current = false;
      setAiState('listening');
      setAudioLevel(0);
      
      // Clean up audio monitoring
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(track => track.stop());
        micStreamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      
      if (speakingTimerRef.current) {
        clearInterval(speakingTimerRef.current);
      }
    } else {
      console.log('User starting recording');
      
      // Request microphone permission explicitly and monitor audio levels
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true })
          .then(stream => {
            console.log('Microphone access granted');
            micStreamRef.current = stream;
            
            // Set up audio level monitoring
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const analyser = audioContext.createAnalyser();
            const microphone = audioContext.createMediaStreamSource(stream);
            
            analyser.fftSize = 256;
            microphone.connect(analyser);
            
            audioContextRef.current = audioContext;
            analyserRef.current = analyser;
            
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            
            const checkAudioLevel = () => {
              if (analyserRef.current && isRecordingRef.current) {
                analyserRef.current.getByteFrequencyData(dataArray);
                const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
                setAudioLevel(Math.round(average));
                
                if (average > 5) {
                  console.log('Audio detected! Level:', Math.round(average));
                }
                
                requestAnimationFrame(checkAudioLevel);
              }
            };
            
            checkAudioLevel();
            
            // Now start speech recognition
            setAnswer('');
            setLiveTranscript('');
            setSpeakingDuration(0);
            setManualStop(false);
            manualStopRef.current = false;
            setIsRecording(true);
            isRecordingRef.current = true;
            setAiState('listening');
            
            try {
              recognitionRef.current.start();
              console.log('Speech recognition start requested');
            } catch (error) {
              console.error('Failed to start recognition:', error);
              setIsRecording(false);
              isRecordingRef.current = false;
            }
            
            // Start duration timer
            speakingTimerRef.current = setInterval(() => {
              setSpeakingDuration(prev => prev + 1);
            }, 1000);
          })
          .catch(error => {
            console.error('Microphone access denied:', error);
            alert('Please allow microphone access to use voice input. Check your browser settings.');
            setMicPermission('denied');
          });
      } else {
        // Fallback if getUserMedia not available
        setAnswer('');
        setLiveTranscript('');
        setLiveTranscript('');
        setSpeakingDuration(0);
        setManualStop(false);
        manualStopRef.current = false;
        setIsRecording(true);
        isRecordingRef.current = true;
        setAiState('listening');
        
        try {
          recognitionRef.current.start();
        } catch (error) {
          console.error('Failed to start recognition:', error);
        }
        
        // Start duration timer
        speakingTimerRef.current = setInterval(() => {
          setSpeakingDuration(prev => prev + 1);
        }, 1000);
      }
    }
  };
  
  // Format duration to MM:SS
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Load companies on mount
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const data = await getCompanies();
        setCompanies(data);
      } catch (error) {
        console.error('Failed to load companies:', error);
        // Use defaults
        setCompanies([
          { name: 'Google', style: 'technical', focusAreas: ['algorithms'] },
          { name: 'Meta', style: 'challenging', focusAreas: ['product-sense'] },
          { name: 'Amazon', style: 'conversational', focusAreas: ['leadership'] },
          { name: 'Startup', style: 'friendly', focusAreas: ['full-stack'] },
          { name: 'Generic Tech', style: 'friendly', focusAreas: ['fundamentals'] }
        ]);
      }
    };
    loadCompanies();
  }, []);
  
  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Simulate AI typing effect
  const simulateTyping = async (text: string, role: 'ai', type: Message['type']) => {
    setIsTyping(true);
    setAiState('speaking');
    
    // Add message immediately but show typing indicator
    setMessages(prev => [...prev, {
      role,
      content: text,
      type,
      timestamp: new Date()
    }]);
    
    // Short delay to simulate speaking
    await new Promise(resolve => setTimeout(resolve, 500));
    setIsTyping(false);
    setAiState('listening');
  };
  
  // Start interview
  const handleStartInterview = async () => {
    setIsLoading(true);
    setAiState('thinking');
    
    try {
      const response: StartInterviewResponse = await startInterview(
        interviewType,
        selectedCompany,
        selectedRole,
        selectedDifficulty
      );
      
      setSessionId(response.sessionId);
      setInterviewerName(response.interviewerName);
      setCurrentRound(response.currentRound);
      setTotalRounds(response.totalRounds);
      setPhase('interview');
      
      // Set first question (no greeting in chat - orb shows it visually)
      setCurrentQuestion(response.firstQuestion);
      
      // Set starter code if coding question
      if (response.firstQuestion.starterCode) {
        setCode(response.firstQuestion.starterCode);
      }
      
      answerStartRef.current = Date.now();
      setAiState('listening');
    } catch (error) {
      console.error('Failed to start interview:', error);
      setAiState('idle');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Submit answer
  const handleSubmitAnswer = async () => {
    console.log('Submit clicked. SessionId:', sessionId, 'Question:', currentQuestion?.question);
    console.log('Answer:', answer, 'Code:', code);
    
    if (!sessionId || !currentQuestion) {
      console.log('Missing sessionId or currentQuestion');
      return;
    }
    if (!answer.trim() && !code.trim()) {
      console.log('Answer and code are empty');
      return;
    }
    
    // Stop recording if active
    if (isRecording && recognitionRef.current) {
      console.log('Stopping recording for answer submit');
      manualStopRef.current = true;
      recognitionRef.current.stop();
      setIsRecording(false);
      isRecordingRef.current = false;
    }
    
    const duration = Date.now() - answerStartRef.current;
    const userAnswer = currentQuestion.type === 'coding' ? code : answer;
    
    console.log('Submitting answer:', userAnswer);
    
    // Add user message
    setMessages(prev => [...prev, {
      role: 'user',
      content: currentQuestion.type === 'coding' ? `\`\`\`javascript\n${code}\n\`\`\`` : answer,
      type: 'answer',
      timestamp: new Date()
    }]);
    
    setAnswer('');
    setAiState('evaluating');
    setIsLoading(true);
    
    try {
      const response = await submitAnswer(
        sessionId,
        currentQuestion.question,
        answer,
        currentQuestion.type === 'coding' ? code : undefined,
        currentQuestion.type,
        duration
      );
      
      // Show evaluation feedback
      setAiState(response.evaluation.score >= 70 ? 'positive' : 'negative');
      await simulateTyping(response.evaluation.feedback, 'ai', 'feedback');
      
      if (response.interviewComplete) {
        // Complete the interview
        await handleCompleteInterview();
      } else if (response.nextQuestion) {
        // Move to next question
        await new Promise(resolve => setTimeout(resolve, 1000));
        setCurrentRound(response.currentRound);
        setCurrentQuestion(response.nextQuestion);
        
        await simulateTyping(
          response.nextQuestion.description 
            ? `${response.nextQuestion.question}\n\n${response.nextQuestion.description}`
            : response.nextQuestion.question,
          'ai',
          'question'
        );
        
        // Set starter code if coding question
        if (response.nextQuestion.starterCode) {
          setCode(response.nextQuestion.starterCode);
        } else {
          setCode('');
        }
        
        answerStartRef.current = Date.now();
        setAiState('listening');
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
      setAiState('negative');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Complete interview
  const handleCompleteInterview = async () => {
    if (!sessionId) return;
    
    setAiState('evaluating');
    setIsLoading(true);
    
    try {
      const response = await completeInterview(sessionId);
      setResults(response);
      setPhase('complete');
      setAiState('idle');
    } catch (error) {
      console.error('Failed to complete interview:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Reset to setup
  const handleReset = () => {
    setPhase('setup');
    setSessionId(null);
    setMessages([]);
    setCurrentQuestion(null);
    setAnswer('');
    setCode('');
    setCurrentRound(1);
    setResults(null);
    setAiState('idle');
  };
  
  // Render setup phase
  const renderSetup = () => (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold mb-2">Configure Your Interview</h2>
        <p className="text-muted-foreground">
          Select your target company and role for a personalized interview experience
        </p>
      </div>
      
      {/* Company Selection */}
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Target Company</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['Google', 'Meta', 'Amazon', 'Startup', 'Generic Tech'].map(company => (
            <button
              key={company}
              onClick={() => setSelectedCompany(company)}
              className={`p-4 rounded-xl border-2 transition-all ${
                selectedCompany === company
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="text-3xl mb-2">{COMPANY_ICONS[company]}</div>
              <div className="font-medium">{company}</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* Role Input */}
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Target Role</h3>
        <input
          type="text"
          value={selectedRole}
          onChange={e => setSelectedRole(e.target.value)}
          placeholder="e.g., Software Engineer, Frontend Developer"
          className="w-full p-4 rounded-lg border bg-background"
        />
      </div>
      
      {/* Difficulty */}
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Experience Level</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { value: 'entry', label: 'Entry Level', desc: 'Intern / New Grad' },
            { value: 'mid', label: 'Mid Level', desc: '2-5 years exp' },
            { value: 'senior', label: 'Senior', desc: '5+ years exp' }
          ].map(level => (
            <button
              key={level.value}
              onClick={() => setSelectedDifficulty(level.value as any)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                selectedDifficulty === level.value
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="font-medium">{level.label}</div>
              <div className="text-sm text-muted-foreground">{level.desc}</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* Interview Type */}
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Interview Type</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { value: 'full-loop', label: 'Full Loop', desc: 'Complete interview' },
            { value: 'behavioral', label: 'Behavioral', desc: 'Soft skills focus' },
            { value: 'technical', label: 'Technical', desc: 'System design + coding' },
            { value: 'coding-only', label: 'Coding Only', desc: 'DSA problems' }
          ].map(type => (
            <button
              key={type.value}
              onClick={() => setInterviewType(type.value)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                interviewType === type.value
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="font-medium">{type.label}</div>
              <div className="text-sm text-muted-foreground">{type.desc}</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* Start Button */}
      <div className="flex justify-center pt-4">
        <Button
          size="lg"
          onClick={handleStartInterview}
          disabled={isLoading}
          className="px-12 py-6 text-lg"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Play className="w-5 h-5 mr-2" />
          )}
          Start Interview
        </Button>
      </div>
    </div>
  );
  
  // Render interview phase
  const renderInterview = () => (
    <div className="h-[calc(100vh-120px)] flex flex-col lg:flex-row gap-6">
      {/* Left: Giant AI Orb - Takes most of the space */}
      <div className="lg:w-[60%] flex flex-col">
        <div className="bg-gradient-to-br from-gray-900 via-gray-950 to-black rounded-3xl p-6 flex-1 min-h-[500px] relative overflow-hidden shadow-2xl">
          <Suspense fallback={
            <div className="w-full h-full flex items-center justify-center">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
            </div>
          }>
            <AIOrb3D state={aiState} intensity={isLoading ? 0.8 : 0.5} />
          </Suspense>
          
          {/* Interviewer Badge - Top Right */}
          <div className="absolute top-6 right-6 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/30 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="font-semibold text-white">{interviewerName}</div>
                <div className="text-xs text-white/60">
                  {COMPANY_ICONS[selectedCompany]} {selectedCompany} • Round {currentRound}/{totalRounds}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right: Question + Answer Interface */}
      <div className="lg:w-[40%] flex flex-col overflow-y-auto">
        {/* Question Display */}
        <div className="mb-6">
          {currentQuestion && (
            <div className="bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/30 rounded-3xl p-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full mb-3">
                <MessageCircle className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">Question {currentRound}</span>
              </div>
              <h2 className="text-xl md:text-2xl font-semibold leading-relaxed">
                {currentQuestion.question}
              </h2>
              {currentQuestion.description && (
                <p className="mt-3 text-base text-muted-foreground">
                  {currentQuestion.description}
                </p>
              )}
            </div>
          )}
        </div>
      
      {/* Code Editor (for coding questions) */}
      {currentQuestion?.type === 'coding' && (
        <div className="mb-6 border-2 rounded-2xl overflow-hidden shadow-lg">
          <div className="bg-muted px-6 py-3 border-b flex items-center gap-3">
            <Code className="w-5 h-5" />
            <span className="font-semibold text-lg">Code Editor</span>
          </div>
          <Editor
            height="300px"
            language="javascript"
            value={code}
            onChange={value => setCode(value || '')}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14
            }}
          />
        </div>
      )}
      
      {/* Voice-Only Answer Interface (for behavioral/self-intro questions) */}
      {currentQuestion?.type !== 'coding' && (
        <div className="mb-6">
          {speechSupported ? (
            <div className="space-y-6">
              {/* Live Transcript Display */}
              <div className="min-h-[140px] max-h-[240px] overflow-y-auto p-8 bg-gradient-to-br from-muted/40 to-muted/20 border-2 border-dashed border-primary/20 rounded-2xl shadow-inner">
                {liveTranscript ? (
                  <div>
                    <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
                      <MessageCircle className="w-4 h-4" />
                      <span>Your Answer</span>
                    </div>
                    <p className="text-xl leading-relaxed">{liveTranscript}</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center italic text-lg h-full flex items-center justify-center">
                    {isRecording ? "🎙️ Listening... Start speaking" : "Your answer will appear here as you speak"}
                  </p>
                )}
              </div>
              
              {/* Voice Control Center */}
              <div className="flex flex-col items-center gap-6 py-8">
                {/* Large Push-to-Talk Button */}
                <button
                  onClick={toggleRecording}
                  disabled={isLoading}
                  className={`relative group ${
                    isRecording 
                      ? 'w-40 h-40 bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700' 
                      : 'w-40 h-40 bg-gradient-to-br from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600'
                  } rounded-full shadow-2xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center`}
                >
                  {/* Outer Ring Animation */}
                  {isRecording && (
                    <>
                      <span className="absolute -inset-4 rounded-full border-4 border-red-400 animate-ping opacity-75" />
                      <span className="absolute -inset-2 rounded-full border-4 border-red-300 animate-pulse" />
                    </>
                  )}
                  
                  {/* Mic Icon */}
                  {isRecording ? (
                    <MicOff className="w-20 h-20 text-white drop-shadow-lg" />
                  ) : (
                    <Mic className="w-20 h-20 text-white drop-shadow-lg" />
                  )}
                </button>
                  
                  {/* Status Text */}
                  <div className="text-center">
                    <p className={`text-xl font-semibold ${isRecording ? 'text-red-500' : 'text-primary'}`}>
                      {isRecording ? 'Recording...' : 'Push to Talk'}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {isRecording ? 'Click again to stop' : 'Click the button to start speaking'}
                    </p>
                  </div>
                
                {/* Speaking Duration */}
                {(isRecording || speakingDuration > 0) && (
                  <div className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-muted to-muted/50 rounded-full shadow-md">
                    <Clock className="w-5 h-5 text-primary" />
                    <span className="text-lg font-mono font-semibold">{formatDuration(speakingDuration)}</span>
                  </div>
                )}
                
                {/* Audio Wave Visualization */}
                {isRecording && (
                  <div className="flex items-center justify-center gap-2 h-16">
                    {[...Array(7)].map((_, i) => (
                      <div
                        key={i}
                        className="w-2 bg-gradient-to-t from-red-500 via-red-400 to-red-300 rounded-full animate-pulse shadow-lg"
                        style={{
                          height: `${30 + Math.random() * 40}px`,
                          animationDelay: `${i * 0.15}s`,
                          animationDuration: `${0.6 + Math.random() * 0.6}s`
                        }}
                      />
                    ))}
                  </div>
                )}
                
                {/* Audio Level Indicator */}
                {isRecording && (
                  <div className="w-full max-w-md">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Microphone Level</span>
                      <span className="text-sm font-mono text-primary">{audioLevel}</span>
                    </div>
                    <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-100 ${
                          audioLevel > 20 ? 'bg-green-500' : audioLevel > 5 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(100, audioLevel * 2)}%` }}
                      />
                    </div>
                    {audioLevel < 5 && (
                      <p className="text-xs text-red-500 mt-2 text-center">
                        ⚠️ No audio detected! Check microphone settings below
                      </p>
                    )}
                  </div>
                )}
                
                {/* Troubleshooting Help */}
                {isRecording && audioLevel < 5 && (
                  <div className="w-full max-w-md bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-left">
                    <h4 className="font-semibold text-yellow-600 mb-2 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Microphone Not Detecting Audio
                    </h4>
                    <ul className="text-sm text-yellow-700 space-y-1">
                      <li>• Check if correct microphone is selected in Windows settings</li>
                      <li>• Unmute your microphone (system tray icon)</li>
                      <li>• Increase microphone volume in Sound settings</li>
                      <li>• Try speaking louder or closer to the mic</li>
                      <li>• Refresh the page and allow mic permission again</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
            ) : (
              <div className="text-center py-12 px-6 bg-muted/30 border-2 border-dashed rounded-xl">
                <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Voice Input Not Available</h3>
                <p className="text-muted-foreground mb-4">
                  Your browser doesn't support voice input. Please use Chrome, Edge, or Safari for the full interview experience.
                </p>
                <div className="mt-6">
                  <textarea
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    placeholder="Type your answer here as a fallback..."
                    className="w-full p-4 border rounded-lg bg-background resize-none"
                    rows={4}
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}
          </div>
        )}
        
      {/* Action Buttons */}
      <div className="mt-4 flex flex-col gap-3">
        <button
          onClick={handleSubmitAnswer}
          disabled={isLoading || (!answer.trim() && !code.trim()) || isRecording}
          className="w-full px-8 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl font-bold text-lg hover:from-green-600 hover:to-green-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-2xl transition-all transform hover:scale-105"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Evaluating...
            </>
          ) : isRecording ? (
            <>
              <MicOff className="w-6 h-6" />
              Stop Recording First
            </>
          ) : (
            <>
              <CheckCircle2 className="w-6 h-6" />
              Submit Answer
            </>
          )}
        </button>
        
        <button
          onClick={handleCompleteInterview}
          disabled={isLoading}
          className="w-full px-6 py-3 border-2 border-red-500/30 text-red-500 rounded-xl font-semibold hover:bg-red-500/10 disabled:opacity-50 transition-all"
        >
          🛑 End Interview
        </button>
      </div>
      
      {/* Helper Text */}
      {currentQuestion?.type !== 'coding' && answer.trim() && !isRecording && (
        <div className="mt-3 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/30 rounded-full">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <p className="text-green-500 text-sm font-medium">
              {answer.trim().split(' ').length} words - Review and submit
            </p>
          </div>
        </div>
      )}
      </div>
    </div>
  );
  
  // Render complete phase
  const renderComplete = () => {
    if (!results) return null;
    
    const verdictConfig = VERDICT_CONFIG[results.verdict] || VERDICT_CONFIG['lean-hire'];
    
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Verdict Header */}
        <div className="text-center p-8 border rounded-2xl bg-gradient-to-br from-card to-muted">
          <div className={`inline-flex items-center gap-3 text-4xl font-bold ${verdictConfig.color}`}>
            {verdictConfig.icon}
            {verdictConfig.label}
          </div>
          <div className="mt-4 text-6xl font-bold">
            {results.overallScore}%
          </div>
          <div className="text-muted-foreground mt-2">Overall Score</div>
        </div>
        
        {/* Score Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(results.scores).map(([key, value]) => (
            <div key={key} className="p-4 border rounded-lg text-center">
              <div className="text-2xl font-bold">{value}%</div>
              <div className="text-sm text-muted-foreground capitalize">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </div>
            </div>
          ))}
        </div>
        
        {/* Strengths & Weaknesses */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 border rounded-lg">
            <h3 className="font-bold text-lg text-green-500 mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Strengths
            </h3>
            <ul className="space-y-2">
              {results.summary.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Star className="w-4 h-4 text-green-500 mt-1 flex-shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="p-6 border rounded-lg">
            <h3 className="font-bold text-lg text-orange-500 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Areas to Improve
            </h3>
            <ul className="space-y-2">
              {results.summary.weaknesses.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-orange-500 mt-1 flex-shrink-0" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        {/* Recommendations */}
        <div className="p-6 border rounded-lg bg-blue-50 dark:bg-blue-950/30">
          <h3 className="font-bold text-lg mb-4">💡 Recommendations</h3>
          <ul className="space-y-2">
            {results.summary.recommendations.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>
        </div>
        
        {/* Readiness Assessment */}
        <div className="p-6 border rounded-lg">
          <h3 className="font-bold text-lg mb-4">📊 Readiness Assessment</h3>
          <p className="text-muted-foreground">{results.summary.readinessAssessment}</p>
        </div>
        
        {/* Actions */}
        <div className="flex justify-center gap-4">
          <Button onClick={handleReset} size="lg">
            <RotateCcw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          <Button 
            variant="outline" 
            size="lg"
            onClick={() => navigate(`/simulations/replay/${sessionId}`)}
          >
            <History className="w-4 h-4 mr-2" />
            Watch Replay
          </Button>
        </div>
      </div>
    );
  };
  
  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/simulations')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-primary" />
              AI Interview Simulator
            </h1>
            <p className="text-muted-foreground">
              {phase === 'setup' && 'Configure your interview settings'}
              {phase === 'interview' && `Interviewing for ${selectedRole} at ${selectedCompany}`}
              {phase === 'complete' && 'Interview Complete'}
            </p>
          </div>
        </div>
        
        {phase !== 'setup' && (
          <div className="flex items-center gap-2 text-sm">
            <Building2 className="w-4 h-4" />
            <span>{COMPANY_ICONS[selectedCompany]} {selectedCompany}</span>
          </div>
        )}
      </div>
      
      {/* Main Content */}
      {phase === 'setup' && renderSetup()}
      {phase === 'interview' && renderInterview()}
      {phase === 'complete' && renderComplete()}
    </div>
  );
};

export default InterviewSimulator;
