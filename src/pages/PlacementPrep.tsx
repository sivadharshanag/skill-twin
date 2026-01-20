import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/shared/ProgressBar';
import DSAPlayground from '@/pages/DSAPlaygroundNew';
import AptitudePlayground from '@/pages/AptitudePlayground';
import { AptitudeTraining } from '@/components/shared/AptitudeTraining';
import { TopicQuizGenerator } from '@/components/shared/TopicQuizGenerator';
import {
  Code2,
  Brain,
  Target,
  Trophy,
  Flame,
  Clock,
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  CheckCircle,
  Play,
  BarChart3,
  Zap,
  TrendingUp,
  FileText,
  Users,
  Award
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { placementPrepApi } from '@/lib/api';

type ViewState = 'hub' | 'dsa-playground' | 'aptitude-playground' | 'aptitude' | 'aptitude-test' | 'topic-quiz';

interface DSACategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  topicsCount: number;
  topics: {
    id: string;
    name: string;
    difficulty: string;
    timeComplexity: string;
  }[];
}

interface AptitudeCategory {
  id: string;
  name: string;
  icon: string;
  subcategories: {
    id: string;
    name: string;
    questionsCount: number;
  }[];
}

interface PlacementProgress {
  dsaOverallScore: number;
  dsaTopicsCompleted: number;
  aptitudeOverallScore: number;
  aptitudeTestsTaken: number;
  interviewReadinessScore: number;
  currentStreak: number;
  longestStreak: number;
}

export default function PlacementPrep() {
  const navigate = useNavigate();
  
  // View state
  const [view, setView] = useState<ViewState>('hub');
  const [selectedAptitudeCategory, setSelectedAptitudeCategory] = useState<string | null>(null);
  const [selectedAptitudeSubcategory, setSelectedAptitudeSubcategory] = useState<string | null>(null);
  
  // Data
  const [dsaCategories, setDsaCategories] = useState<DSACategory[]>([]);
  const [aptitudeCategories, setAptitudeCategories] = useState<AptitudeCategory[]>([]);
  const [progress, setProgress] = useState<PlacementProgress | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    try {
      const [dsaRes, aptRes, progressRes] = await Promise.all([
        placementPrepApi.getDSACategories(),
        placementPrepApi.getAptitudeCategories(),
        placementPrepApi.getProgress()
      ]);
      
      if (dsaRes.success) setDsaCategories(dsaRes.data);
      if (aptRes.success) setAptitudeCategories(aptRes.data);
      if (progressRes.success) setProgress(progressRes.data);
    } catch (error) {
      console.error('Failed to load placement data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleDSAPlaygroundClick = () => {
    setView('dsa-playground');
  };
  
  const handleAptitudePlaygroundClick = () => {
    setView('aptitude-playground');
  };

  const handleTopicQuizClick = () => {
    setView('topic-quiz');
  };
  
  const handleAptitudeCategoryClick = (categoryId: string) => {
    setSelectedAptitudeCategory(categoryId);
    setView('aptitude');
  };
  
  const handleStartAptitudeTest = (subcategoryId?: string) => {
    setSelectedAptitudeSubcategory(subcategoryId || null);
    setView('aptitude-test');
  };
  
  const handleBack = () => {
    if (view === 'dsa-playground') {
      setView('hub');
    } else if (view === 'aptitude-playground') {
      setView('hub');
    } else if (view === 'topic-quiz') {
      setView('hub');
    } else if (view === 'aptitude-test') {
      setView('aptitude');
      setSelectedAptitudeSubcategory(null);
    } else if (view === 'aptitude') {
      setView('hub');
      setSelectedAptitudeCategory(null);
    }
  };
  
  const handleAptitudeComplete = () => {
    loadData(); // Refresh progress
    setView('aptitude');
    setSelectedAptitudeSubcategory(null);
  };
  
  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading placement preparation...</p>
        </div>
      </div>
    );
  }
  
  // DSA Playground View (NEW - Interactive Learning)
  if (view === 'dsa-playground') {
    return <DSAPlayground onBack={handleBack} />;
  }
  
  // Aptitude Playground View (NEW - Visual Learning)
  if (view === 'aptitude-playground') {
    return <AptitudePlayground onBack={handleBack} />;
  }

  // Topic Quiz Generator View (NEW - AI Quiz Generation)
  if (view === 'topic-quiz') {
    return <TopicQuizGenerator onBack={handleBack} />;
  }
  
  // Aptitude Test View
  if (view === 'aptitude-test' && selectedAptitudeCategory) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        <Button variant="ghost" onClick={handleBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Categories
        </Button>
        <AptitudeTraining
          categoryId={selectedAptitudeCategory}
          subcategoryId={selectedAptitudeSubcategory || undefined}
          onComplete={handleAptitudeComplete}
          onBack={handleBack}
        />
      </div>
    );
  }
  
  // Aptitude Category Subcategories View
  if (view === 'aptitude' && selectedAptitudeCategory) {
    const category = aptitudeCategories.find(c => c.id === selectedAptitudeCategory);
    
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={handleBack} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span className="text-3xl">{category?.icon}</span>
              {category?.name}
            </h1>
            <p className="text-muted-foreground">Select a topic or take a mixed test</p>
          </div>
        </div>
        
        {/* Mixed Test Option */}
        <button
          onClick={() => handleStartAptitudeTest()}
          className="w-full card-surface p-6 text-left hover:border-primary/50 transition-all group border-2 border-dashed border-primary/30"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                  Mixed Practice Test
                </h3>
                <p className="text-sm text-muted-foreground">
                  Questions from all topics • Best for interview prep
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground font-medium flex items-center gap-2 shrink-0">
              Start Test
              <Play className="w-4 h-4" />
            </div>
          </div>
        </button>
        
        {/* Subcategories */}
        <div className="grid gap-4">
          {category?.subcategories.map((sub) => (
            <button
              key={sub.id}
              onClick={() => handleStartAptitudeTest(sub.id)}
              className="card-surface p-6 text-left hover:border-primary/50 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                    <Brain className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                      {sub.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {sub.questionsCount} questions available
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }
  
  // Main Hub View
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header with Back Button */}
      <div>
        <Button variant="ghost" onClick={() => navigate('/')} className="gap-2 mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Overview
        </Button>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
          <Target className="w-8 h-8 text-primary" />
          Placement Preparation
        </h1>
        <p className="text-muted-foreground mt-1">
          Master DSA & Aptitude with visual learning and smart practice
        </p>
      </div>
      
      {/* Progress Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {progress?.interviewReadinessScore || 0}%
              </p>
              <p className="text-xs text-muted-foreground">Interview Ready</p>
            </div>
          </div>
        </div>
        
        <div className="card-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-ready/10 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-ready" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {progress?.dsaTopicsCompleted || 0}
              </p>
              <p className="text-xs text-muted-foreground">DSA Topics Mastered</p>
            </div>
          </div>
        </div>
        
        <div className="card-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-caution/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-caution" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {progress?.aptitudeTestsTaken || 0}
              </p>
              <p className="text-xs text-muted-foreground">Aptitude Tests</p>
            </div>
          </div>
        </div>
        
        <div className="card-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
              <Flame className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {progress?.currentStreak || 0} days
              </p>
              <p className="text-xs text-muted-foreground">Current Streak</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Two Main Tracks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* DSA Track */}
        <div className="card-surface p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <Code2 className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">DSA Track</h2>
                <p className="text-sm text-muted-foreground">Interactive data structures & algorithms</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{progress?.dsaOverallScore || 0}%</p>
              <p className="text-xs text-muted-foreground">Mastery</p>
            </div>
          </div>
          
          <ProgressBar value={progress?.dsaOverallScore || 0} variant="primary" size="md" />
          
          {/* Interactive Playground Launch Button */}
          <button
            onClick={handleDSAPlaygroundClick}
            className="w-full card-surface border-2 border-dashed border-primary/40 bg-gradient-to-r from-primary/5 to-primary/10 p-5 rounded-xl hover:border-primary transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                    Interactive DSA Playground
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary font-medium">NEW</span>
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Hands-on learning with real-time visualizations • Array, Stack, Queue, Linked List
                  </p>
                </div>
              </div>
              <div className="px-4 py-2 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground font-medium flex items-center gap-2 shrink-0">
                Launch
                <Play className="w-4 h-4" />
              </div>
            </div>
          </button>
          
          <div className="pt-4 border-t border-border">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Zap className="w-4 h-4 text-primary" />
              <span>Learn by doing - Insert, delete, search with live animations</span>
            </div>
          </div>
        </div>
        
        {/* Aptitude Track */}
        <div className="card-surface p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-caution/20 to-caution/5 flex items-center justify-center">
                <Brain className="w-7 h-7 text-caution" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">Aptitude Track</h2>
                <p className="text-sm text-muted-foreground">Visual learning & timed tests</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-caution">{progress?.aptitudeOverallScore || 0}%</p>
              <p className="text-xs text-muted-foreground">Accuracy</p>
            </div>
          </div>
          
          <ProgressBar value={progress?.aptitudeOverallScore || 0} variant="caution" size="md" />
          
          {/* Visual Learning Launch Button */}
          <button
            onClick={handleAptitudePlaygroundClick}
            className="w-full card-surface border-2 border-dashed border-caution/40 bg-gradient-to-r from-caution/5 to-caution/10 p-5 rounded-xl hover:border-caution transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-caution/20 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-caution" />
                </div>
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-foreground group-hover:text-caution transition-colors flex items-center gap-2">
                    Visual Aptitude Learning
                    <span className="text-xs px-2 py-0.5 rounded-full bg-caution/20 text-caution font-medium">NEW</span>
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Step-by-step animations • 10 topics • Shortcuts & formulas
                  </p>
                </div>
              </div>
              <div className="px-4 py-2 rounded-md bg-caution hover:bg-caution/90 text-primary-foreground font-medium flex items-center gap-2 shrink-0">
                Learn
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
          </button>
          
          <div className="pt-4 border-t border-border">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Zap className="w-4 h-4 text-caution" />
              <span>Learn visually, then test with timer - Complete aptitude mastery</span>
            </div>
          </div>
        </div>
      </div>

      {/* Topic-Based Quiz Section */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-500/5 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-purple-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Topic Revision Quiz</h2>
            <p className="text-sm text-muted-foreground">AI-generated quizzes on any CS topic for placement prep</p>
          </div>
        </div>

        <button
          onClick={handleTopicQuizClick}
          className="w-full card-surface border-2 border-dashed border-purple-500/40 bg-gradient-to-r from-purple-500/5 to-purple-500/10 p-5 rounded-xl hover:border-purple-500 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Brain className="w-6 h-6 text-purple-500" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-semibold text-foreground group-hover:text-purple-500 transition-colors flex items-center gap-2">
                  Generate Custom Quiz
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-500 font-medium">AI</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  OS, DBMS, Networks, OOP, System Design & more • Instant quiz generation
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-md bg-purple-500 hover:bg-purple-600 text-white font-medium flex items-center gap-2 shrink-0">
              Start
              <Zap className="w-4 h-4" />
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2">
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">Operating Systems</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">DBMS</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">Computer Networks</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">OOP Concepts</span>
          </div>
        </div>
      </div>

      {/* Resume Templates Section */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-blue-500/5 flex items-center justify-center">
            <FileText className="w-7 h-7 text-blue-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Resume Templates</h2>
            <p className="text-sm text-muted-foreground">ATS-optimized, professionally designed resume templates</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/resume-templates')}
          className="w-full card-surface border-2 border-dashed border-blue-500/40 bg-gradient-to-r from-blue-500/5 to-blue-500/10 p-5 rounded-xl hover:border-blue-500 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Award className="w-6 h-6 text-blue-500" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-semibold text-foreground group-hover:text-blue-500 transition-colors flex items-center gap-2">
                  Browse Template Library
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 font-medium">Official</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  Download editable DOCX templates • SDE, Data Science & more
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-md bg-blue-500 hover:bg-blue-600 text-white font-medium flex items-center gap-2 shrink-0">
              Browse
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2">
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">✅ ATS Optimized</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">📝 Editable</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">🎯 Role-Specific</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">⭐ Professional</span>
          </div>
        </div>
      </div>

      {/* Community Notes Section */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 flex items-center justify-center">
            <FileText className="w-7 h-7 text-emerald-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Community Notes</h2>
            <p className="text-sm text-muted-foreground">Share and access study materials uploaded by students</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/community-notes')}
          className="w-full card-surface border-2 border-dashed border-emerald-500/40 bg-gradient-to-r from-emerald-500/5 to-emerald-500/10 p-5 rounded-xl hover:border-emerald-500 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-emerald-500" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-semibold text-foreground group-hover:text-emerald-500 transition-colors flex items-center gap-2">
                  Browse Notes Library
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-medium">Community</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  PDF, DOCX & more • Filter by category • Download & Upload
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-600 text-white font-medium flex items-center gap-2 shrink-0">
              Explore
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2">
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">📄 PDF Notes</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">📝 DOCX Files</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">🖼️ Images</span>
          </div>
          <div className="text-xs text-center p-2 rounded-md bg-muted/50">
            <span className="font-semibold text-foreground">📚 All Topics</span>
          </div>
        </div>
      </div>

      {/*   </div>
          </div>
        </div>
      </div>
      
      {/* Features Highlight */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-surface p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Play className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Visual Learning</h3>
            <p className="text-sm text-muted-foreground">See how algorithms work step-by-step</p>
          </div>
        </div>
        
        <div className="card-surface p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-caution/10 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6 text-caution" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Progress Tracking</h3>
            <p className="text-sm text-muted-foreground">Track mastery across all topics</p>
          </div>
        </div>
        
        <div className="card-surface p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-ready/10 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6 text-ready" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Interview Ready</h3>
            <p className="text-sm text-muted-foreground">Company-focused preparation</p>
          </div>
        </div>
      </div>
    </div>
  );
}
