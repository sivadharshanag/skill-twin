import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { learningApi } from "@/lib/api";
import {
  BookOpen,
  Video,
  FileText,
  Code,
  CheckCircle,
  Circle,
  Clock,
  ArrowRight,
  ExternalLink,
  Loader2,
  ArrowLeft,
  Sparkles,
  Play,
  Trophy,
  Target,
  Lightbulb,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Save,
  MessageSquare
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Resource {
  id: string;
  category: 'doc' | 'video' | 'interactive' | 'article' | 'cheatsheet';
  title: string;
  url: string;
  provider: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedMinutes: number;
  description: string;
  order: number;
}

interface ResourceData {
  notes: string;
  isHelpful?: boolean;
  lastUpdated: string;
}

interface LearningGuide {
  skillName: string;
  resources: Resource[];
  isAIGenerated: boolean;
  progress: {
    completedResources: string[];
    totalTimeSpent: number;
    practiceUnlocked: boolean;
    learningPhaseComplete: boolean;
    resourceData: Record<string, ResourceData>;
  };
  skill: {
    mastery: number;
    confidence: number;
    status: string;
  } | null;
  stats: {
    totalResources: number;
    completedCount: number;
    totalEstimatedTime: number;
    remainingResources: number;
    recommendedMinResources: number;
    progressPercent: number;
  };
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'doc': return <FileText className="w-4 h-4" />;
    case 'video': return <Video className="w-4 h-4" />;
    case 'interactive': return <Code className="w-4 h-4" />;
    case 'article': return <BookOpen className="w-4 h-4" />;
    case 'cheatsheet': return <Lightbulb className="w-4 h-4" />;
    default: return <BookOpen className="w-4 h-4" />;
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'doc': return 'bg-blue-500/15 text-blue-500 border-blue-500/30';
    case 'video': return 'bg-red-500/15 text-red-500 border-red-500/30';
    case 'interactive': return 'bg-green-500/15 text-green-500 border-green-500/30';
    case 'article': return 'bg-purple-500/15 text-purple-500 border-purple-500/30';
    case 'cheatsheet': return 'bg-yellow-500/15 text-yellow-500 border-yellow-500/30';
    default: return 'bg-gray-500/15 text-gray-500 border-gray-500/30';
  }
};

const getDifficultyColor = (difficulty: string) => {
  switch (difficulty) {
    case 'beginner': return 'text-ready';
    case 'intermediate': return 'text-caution';
    case 'advanced': return 'text-warning';
    default: return 'text-muted-foreground';
  }
};

// Helper function to determine if a skill is coding-related
const isCodingSkill = (skill: string): boolean => {
  const codingKeywords = [
    'javascript', 'typescript', 'python', 'java', 'c++', 'cpp', 'c#', 'csharp',
    'go', 'golang', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql',
    'react', 'vue', 'angular', 'node', 'express', 'mongodb', 'mysql', 'postgresql',
    'html', 'css', 'sass', 'scss', 'tailwind', 'bootstrap',
    'django', 'flask', 'spring', 'laravel', 'rails',
    'algorithm', 'data structure', 'dsa', 'leetcode', 'coding',
    'api', 'rest', 'graphql', 'backend', 'frontend', 'fullstack', 'full stack',
    'git', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'devops', 'ci/cd',
    'testing', 'jest', 'mocha', 'pytest', 'junit'
  ];
  const skillLower = skill.toLowerCase();
  return codingKeywords.some(keyword => skillLower.includes(keyword));
};

const Learn = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const skillName = searchParams.get('skill') || '';
  const taskId = searchParams.get('taskId') || '';
  const weekNumber = searchParams.get('weekNumber') || '';
  
  // Determine practice mode based on skill type
  const practiceMode = isCodingSkill(skillName) ? 'coding' : 'quiz';
  
  const [guide, setGuide] = useState<LearningGuide | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [resourceData, setResourceData] = useState<Record<string, ResourceData>>({});
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = user?.name?.split(' ')[0] || 'there';

  useEffect(() => {
    if (skillName) {
      loadLearningGuide();
    }
  }, [skillName]);

  const loadLearningGuide = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await learningApi.getGuide(skillName);
      setGuide(data);
      setCompletedIds(new Set(data.progress.completedResources));
      setResourceData(data.progress.resourceData || {});
    } catch (err: any) {
      console.error('Failed to load learning guide:', err);
      setError(err.message || 'Failed to load learning guide');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleNote = (resourceId: string, currentNote: string) => {
    if (expandedNoteId === resourceId) {
      setExpandedNoteId(null);
    } else {
      setExpandedNoteId(resourceId);
      setNoteContent(currentNote || "");
    }
  };

  const handleSaveNote = async (resourceId: string) => {
    setIsSavingNote(true);
    try {
      await learningApi.saveResourceData(skillName, resourceId, { notes: noteContent });
      
      // Update local state
      setResourceData(prev => ({
        ...prev,
        [resourceId]: {
          ...prev[resourceId],
          notes: noteContent,
          lastUpdated: new Date().toISOString()
        }
      }));
      setExpandedNoteId(null);
    } catch (err) {
      console.error('Failed to save note:', err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleToggleResource = async (resource: Resource) => {
    const isCompleted = completedIds.has(resource.id);
    
    // Optimistic update
    const newCompleted = new Set(completedIds);
    if (isCompleted) {
      newCompleted.delete(resource.id);
    } else {
      newCompleted.add(resource.id);
    }
    setCompletedIds(newCompleted);
    
    try {
      if (isCompleted) {
        await learningApi.uncompleteResource(skillName, resource.id);
      } else {
        await learningApi.completeResource(skillName, resource.id, resource.title, resource.estimatedMinutes);
      }
    } catch (err) {
      // Revert on error
      setCompletedIds(completedIds);
      console.error('Failed to update resource:', err);
    }
  };

  const handleUnlockPractice = async () => {
    setIsUnlocking(true);
    try {
      await learningApi.unlockPractice(skillName);
      const params = new URLSearchParams();
      params.set('skill', skillName);
      params.set('mode', practiceMode);
      params.set('duration', '30');
      if (taskId) params.set('taskId', taskId);
      if (weekNumber) params.set('weekNumber', weekNumber);
      navigate(`/practice?${params.toString()}`);
    } catch (err) {
      console.error('Failed to unlock practice:', err);
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleSkipToPractice = () => {
    const params = new URLSearchParams();
    params.set('skill', skillName);
    params.set('mode', practiceMode);
    params.set('duration', '30');
    if (taskId) params.set('taskId', taskId);
    if (weekNumber) params.set('weekNumber', weekNumber);
    navigate(`/practice?${params.toString()}`);
  };

  const completedCount = completedIds.size;
  const totalResources = guide?.resources.length || 0;
  const progressPercent = totalResources > 0 ? Math.round((completedCount / totalResources) * 100) : 0;
  const estimatedTimeCompleted = guide?.resources
    .filter(r => completedIds.has(r.id))
    .reduce((sum, r) => sum + r.estimatedMinutes, 0) || 0;
  const estimatedTimeRemaining = (guide?.stats.totalEstimatedTime || 0) - estimatedTimeCompleted;
  const canUnlock = completedCount >= 3 || estimatedTimeCompleted >= 30;

  if (!skillName) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <AlertTriangle className="w-12 h-12 text-warning" />
          <p className="text-muted-foreground">No skill specified. Please select a skill from the roadmap.</p>
          <Button onClick={() => navigate('/roadmap')}>Go to Roadmap</Button>
        </div>
      </MainLayout>
    );
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading learning guide for {skillName}...</p>
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <AlertTriangle className="w-12 h-12 text-warning" />
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={loadLearningGuide}>Try Again</Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => navigate('/roadmap')} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Roadmap
        </Button>

        {/* Header */}
        <div className="card-surface p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary/15 flex items-center justify-center">
                <BookOpen className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Learn {skillName}
                </h1>
                <p className="text-muted-foreground">
                  Hey {firstName}! Complete these resources to build a strong foundation.
                </p>
              </div>
            </div>
            {guide?.isAIGenerated && (
              <span className="text-xs px-2 py-1 rounded-full bg-primary/15 text-primary flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                AI Curated
              </span>
            )}
          </div>

          {/* Current Skill Status */}
          {guide?.skill && (
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-muted-foreground">Current Mastery:</span>
                  <span className={cn(
                    "ml-2 font-semibold",
                    guide.skill.mastery >= 70 ? "text-ready" :
                    guide.skill.mastery >= 50 ? "text-caution" : "text-warning"
                  )}>
                    {guide.skill.mastery}%
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Confidence:</span>
                  <span className="ml-2 font-semibold text-foreground">{guide.skill.confidence}%</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <span className={cn(
                    "ml-2 font-semibold capitalize",
                    guide.skill.status === 'strong' ? "text-ready" :
                    guide.skill.status === 'developing' ? "text-caution" : "text-warning"
                  )}>
                    {guide.skill.status}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Progress Card */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Your Progress</h3>
              <p className="text-sm text-muted-foreground">
                {completedCount} of {totalResources} resources completed • {estimatedTimeCompleted} min spent
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-primary">{progressPercent}%</span>
              <p className="text-xs text-muted-foreground">~{estimatedTimeRemaining} min remaining</p>
            </div>
          </div>
          <ProgressBar value={progressPercent} variant={progressPercent === 100 ? "ready" : "primary"} size="lg" />
          
          {/* Unlock Status */}
          <div className="mt-4 pt-4 border-t border-border">
            {canUnlock ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-ready">
                  <Trophy className="w-5 h-5" />
                  <span className="font-medium">Practice Unlocked!</span>
                </div>
                <Button onClick={handleUnlockPractice} disabled={isUnlocking} className="gap-2">
                  {isUnlocking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Start Practice
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Target className="w-5 h-5" />
                  <span>Complete {3 - completedCount} more resources to unlock practice</span>
                </div>
                <Button variant="outline" onClick={handleSkipToPractice} className="gap-2 text-xs">
                  Skip to Practice
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Tip Card */}
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">
                💡 Learning Tip
              </p>
              <p className="text-sm text-muted-foreground">
                Studies show learners who complete resources before practicing score 67% higher on challenges. 
                Take your time with each resource!
              </p>
            </div>
          </div>
        </div>

        {/* Resources List */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-foreground">Learning Resources</h3>
          
          {guide?.resources.map((resource, index) => {
            const isCompleted = completedIds.has(resource.id);
            const data = resourceData[resource.id];
            const hasNotes = !!data?.notes;
            const isNoteExpanded = expandedNoteId === resource.id;
            
            return (
              <div
                key={resource.id}
                className={cn(
                  "card-surface p-4 transition-all duration-200",
                  isCompleted && "bg-ready/5 border-ready/30"
                )}
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => handleToggleResource(resource)}
                    className="mt-1 flex-shrink-0"
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-6 h-6 text-ready" />
                    ) : (
                      <Circle className="w-6 h-6 text-muted-foreground hover:text-primary transition-colors" />
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className={cn(
                          "font-medium",
                          isCompleted ? "text-muted-foreground line-through" : "text-foreground"
                        )}>
                          {resource.title}
                        </h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {resource.description}
                        </p>
                      </div>
                      
                      {/* Open Link Button */}
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <Button variant="outline" size="sm" className="gap-2">
                          <ExternalLink className="w-4 h-4" />
                          Open
                        </Button>
                      </a>
                    </div>

                    {/* Meta info */}
                    <div className="flex items-center gap-3 mt-3 flex-wrap">
                      <span className={cn(
                        "text-xs px-2 py-1 rounded-full border flex items-center gap-1",
                        getCategoryColor(resource.category)
                      )}>
                        {getCategoryIcon(resource.category)}
                        {resource.category}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {resource.estimatedMinutes} min
                      </span>
                      <span className={cn(
                        "text-xs capitalize",
                        getDifficultyColor(resource.difficulty)
                      )}>
                        {resource.difficulty}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {resource.provider}
                      </span>
                      
                      {/* Notes Toggle */}
                      <button
                        onClick={() => handleToggleNote(resource.id, data?.notes || "")}
                        className={cn(
                          "text-xs flex items-center gap-1 transition-colors ml-auto",
                          hasNotes ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <MessageSquare className="w-3 h-3" />
                        {hasNotes ? "Edit Notes" : "Add Note"}
                        {isNoteExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                    </div>

                    {/* Enhanced Feature: Inline Notes */}
                    {isNoteExpanded && (
                      <div className="mt-4 pt-3 border-t border-border animate-slide-down">
                        <textarea
                          value={noteContent}
                          onChange={(e) => setNoteContent(e.target.value)}
                          placeholder={`Write your key takeaways from "${resource.title}"...`}
                          className="w-full h-24 p-3 rounded-md bg-background border border-input text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <div className="mt-2 flex justify-end gap-2">
                           <Button 
                             size="sm" 
                             variant="secondary" 
                             onClick={() => setExpandedNoteId(null)}
                           >
                             Cancel
                           </Button>
                           <Button 
                             size="sm" 
                             onClick={() => handleSaveNote(resource.id)}
                             disabled={isSavingNote}
                           >
                             {isSavingNote ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <Save className="w-3 h-3 mr-2" />}
                             Save Note
                           </Button>
                        </div>
                      </div>
                    )}
                    
                    {/* Enhanced Feature: AI Context (Simulated) */}
                    {!isCompleted && !isNoteExpanded && (
                      <div className="mt-3 bg-primary/5 border border-primary/10 rounded px-3 py-2 text-xs text-muted-foreground flex items-start gap-2">
                        <Sparkles className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                        <span>
                          <span className="font-semibold text-primary mr-1">Why learn this?</span>
                          Mastering {resource.category === 'doc' ? 'documentation' : resource.category}s is essential for building scalable {skillName} applications and acing interviews.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="card-surface p-6 text-center">
          {canUnlock ? (
            <>
              <Trophy className="w-12 h-12 text-ready mx-auto mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">
                You're Ready to Practice! 🎉
              </h3>
              <p className="text-muted-foreground mb-4">
                Great job completing the learning resources. Now test your knowledge with coding challenges!
              </p>
              <Button onClick={handleUnlockPractice} disabled={isUnlocking} size="lg" className="gap-2">
                {isUnlocking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                Start Coding Practice
              </Button>
            </>
          ) : (
            <>
              <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">
                Keep Learning!
              </h3>
              <p className="text-muted-foreground mb-4">
                Complete {3 - completedCount} more resources to unlock practice mode, 
                or skip ahead if you're feeling confident.
              </p>
              <div className="flex items-center justify-center gap-3">
                <Button variant="outline" onClick={handleSkipToPractice}>
                  Skip to Practice
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default Learn;
