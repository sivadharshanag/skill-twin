import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, Clock, TrendingUp, ArrowLeft, ExternalLink,
  CheckCircle, AlertTriangle, AlertCircle, Calendar,
  Play, ChevronDown, ChevronUp, Loader2, Target,
  Youtube, FileText, Github, Code, Brain, Gauge, Trophy
} from 'lucide-react';
import { courseApi, quizApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useSkillTwin } from '@/context/SkillTwinContext';

const resourceIcons: Record<string, any> = {
  'youtube': Youtube,
  'docs': FileText,
  'article': FileText,
  'github': Github,
  'practice': Code,
  'video': Play,
  'book': BookOpen
};

const difficultyColors = {
  'beginner': 'text-green-500 bg-green-500/10 border-green-500/30',
  'intermediate': 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30',
  'advanced': 'text-red-500 bg-red-500/10 border-red-500/30'
};

export default function CourseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { refreshRoadmap } = useSkillTwin();
  
  const [course, setCourse] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Cognitive Load Analysis State
  const [loadAnalysis, setLoadAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [showLoadWarning, setShowLoadWarning] = useState(false);
  
  // Enrollment State
  const [enrolling, setEnrolling] = useState(false);
  const [acceptedWarning, setAcceptedWarning] = useState(false);
  
  // UI State
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set([0]));

  useEffect(() => {
    if (slug) {
      fetchCourse();
    }
  }, [slug]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await courseApi.getCourseBySlug(slug!);
      console.log('Course API Response:', response.data);
      console.log('Enrollment:', response.data.enrollment);
      setCourse(response.data.course);
      setEnrollment(response.data.enrollment);
      
      // Fetch quizzes if enrolled
      if (response.data.enrollment) {
        try {
          const quizzesResponse = await quizApi.getQuizzesForCourse(response.data.course._id);
          setQuizzes(quizzesResponse.data || []);
        } catch (err) {
          console.error('Error fetching quizzes:', err);
          // Don't fail the whole page if quizzes fail
        }
      }
    } catch (err) {
      console.error('Error fetching course:', err);
      setError('Failed to load course. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // THE KEY FEATURE: Analyze Cognitive Load Before Enrollment
  const analyzeLoad = async () => {
    try {
      setAnalyzing(true);
      const response = await courseApi.analyzeLoad(slug!);
      setLoadAnalysis(response.data);
      setShowLoadWarning(true);
    } catch (err) {
      console.error('Error analyzing load:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      await courseApi.enrollInCourse(slug!, {
        startWeek: loadAnalysis?.optimalStartWeek || 1,
        acceptWarning: acceptedWarning,
        weeklyHoursCommitted: course.weeklyCommitment
      });
      
      // Refresh course to show enrollment status
      await fetchCourse();
      
      // Refresh roadmap to show new course tasks
      try {
        await refreshRoadmap();
      } catch (err) {
        console.error('Failed to refresh roadmap:', err);
      }
      
      setShowLoadWarning(false);
    } catch (err) {
      console.error('Error enrolling:', err);
    } finally {
      setEnrolling(false);
    }
  };

  const toggleModule = (week: number) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(week)) {
      newExpanded.delete(week);
    } else {
      newExpanded.add(week);
    }
    setExpandedModules(newExpanded);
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

  if (error || !course) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Course Not Found</h2>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate('/courses')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Courses
          </Button>
        </div>
      </MainLayout>
    );
  }

  const skillImpacts = course.skillTwinImpact ? Object.entries(course.skillTwinImpact) : [];

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <button 
          onClick={() => navigate('/courses')}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </button>

        {/* Course Header */}
        <div className="bg-card border rounded-2xl p-8 mb-6">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Course Image */}
            <div className="lg:w-1/3">
              <div className="aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
                {course.thumbnailUrl ? (
                  <img 
                    src={course.thumbnailUrl} 
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="w-16 h-16 text-primary/30" />
                  </div>
                )}
              </div>
            </div>

            {/* Course Info */}
            <div className="lg:w-2/3">
              <div className="flex flex-wrap gap-2 mb-3">
                <span className={cn("px-3 py-1 rounded-full text-sm font-medium border", difficultyColors[course.difficulty as keyof typeof difficultyColors])}>
                  {course.difficulty}
                </span>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-muted text-muted-foreground">
                  {course.category}
                </span>
              </div>

              <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
              <p className="text-muted-foreground text-lg mb-6">{course.description}</p>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <Clock className="w-6 h-6 mx-auto mb-2 text-primary" />
                  <div className="font-bold text-xl">{course.weeklyCommitment}h</div>
                  <div className="text-sm text-muted-foreground">per week</div>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <Calendar className="w-6 h-6 mx-auto mb-2 text-primary" />
                  <div className="font-bold text-xl">{course.durationWeeks}</div>
                  <div className="text-sm text-muted-foreground">weeks</div>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <BookOpen className="w-6 h-6 mx-auto mb-2 text-primary" />
                  <div className="font-bold text-xl">{course.modules?.length || 0}</div>
                  <div className="text-sm text-muted-foreground">modules</div>
                </div>
              </div>

              {/* Enrollment Button or Status */}
              {enrollment ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-500" />
                    <div>
                      <div className="font-semibold text-green-600">Enrolled</div>
                      <div className="text-sm text-muted-foreground">
                        Progress: {enrollment.progress}%
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <Button 
                  size="lg" 
                  className="w-full lg:w-auto"
                  onClick={analyzeLoad}
                  disabled={analyzing}
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing Roadmap Fit...
                    </>
                  ) : (
                    <>
                      <Target className="w-5 h-5 mr-2" />
                      Add to My Roadmap
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* COGNITIVE LOAD WARNING MODAL - THE KEY INNOVATION */}
        {showLoadWarning && loadAnalysis && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-card border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center",
                      loadAnalysis.analysis.warningLevel === 'none' ? 'bg-green-500/20' :
                      loadAnalysis.analysis.warningLevel === 'low' ? 'bg-yellow-500/20' :
                      loadAnalysis.analysis.warningLevel === 'medium' ? 'bg-orange-500/20' :
                      'bg-red-500/20'
                    )}>
                      <Brain className={cn(
                        "w-6 h-6",
                        loadAnalysis.analysis.warningLevel === 'none' ? 'text-green-500' :
                        loadAnalysis.analysis.warningLevel === 'low' ? 'text-yellow-500' :
                        loadAnalysis.analysis.warningLevel === 'medium' ? 'text-orange-500' :
                        'text-red-500'
                      )} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Cognitive Load Analysis</h2>
                      <p className="text-sm text-muted-foreground">SkillTwin Intelligence Report</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowLoadWarning(false)}
                    className="p-2 hover:bg-muted rounded-lg"
                  >
                    ×
                  </button>
                </div>

                {/* Load Meter - Visual Representation */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Weekly Load</span>
                    <span className="text-sm text-muted-foreground">
                      {loadAnalysis.analysis.totalLoad}h / 15h max
                    </span>
                  </div>
                  <div className="h-4 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-500",
                        loadAnalysis.analysis.loadPercentage <= 60 ? 'bg-green-500' :
                        loadAnalysis.analysis.loadPercentage <= 80 ? 'bg-yellow-500' :
                        loadAnalysis.analysis.loadPercentage <= 100 ? 'bg-orange-500' :
                        'bg-red-500'
                      )}
                      style={{ width: `${Math.min(100, loadAnalysis.analysis.loadPercentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                    <span>Current: {loadAnalysis.analysis.currentLoad}h</span>
                    <span>+ Course: {loadAnalysis.analysis.newCourseLoad}h</span>
                  </div>
                </div>

                {/* Success Probability */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-muted/30 rounded-xl text-center">
                    <Gauge className="w-8 h-8 mx-auto mb-2 text-primary" />
                    <div className="text-3xl font-bold">{loadAnalysis.analysis.successProbability}%</div>
                    <div className="text-sm text-muted-foreground">Success Probability</div>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-xl text-center">
                    <TrendingUp className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    <div className="text-3xl font-bold">{loadAnalysis.analysis.stabilityScore}%</div>
                    <div className="text-sm text-muted-foreground">SkillTwin Stability</div>
                  </div>
                </div>

                {/* Warning Message */}
                <div className={cn(
                  "p-4 rounded-xl mb-6 border",
                  loadAnalysis.analysis.warningLevel === 'none' ? 'bg-green-500/10 border-green-500/30' :
                  loadAnalysis.analysis.warningLevel === 'low' ? 'bg-yellow-500/10 border-yellow-500/30' :
                  loadAnalysis.analysis.warningLevel === 'medium' ? 'bg-orange-500/10 border-orange-500/30' :
                  'bg-red-500/10 border-red-500/30'
                )}>
                  <div className="flex items-start gap-3">
                    {loadAnalysis.analysis.warningLevel === 'none' ? (
                      <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                    ) : loadAnalysis.analysis.warningLevel === 'low' ? (
                      <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                    )}
                    <div>
                      <p className="font-medium">{loadAnalysis.analysis.message}</p>
                      {loadAnalysis.analysis.suggestedStartWeek > 0 && (
                        <p className="text-sm mt-2 text-muted-foreground">
                          💡 Suggested: Start in week {loadAnalysis.analysis.suggestedStartWeek} for optimal results
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* SkillTwin Impact Preview */}
                {skillImpacts.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      Expected SkillTwin Impact
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {skillImpacts.map(([skill, impact]) => (
                        <div key={skill} className="px-3 py-2 bg-green-500/10 text-green-600 rounded-lg flex items-center gap-2">
                          <span className="font-medium">{skill}</span>
                          <span className="text-sm">+{impact as number}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Prerequisites Check */}
                {loadAnalysis.prerequisites && !loadAnalysis.prerequisites.met && (
                  <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl mb-6">
                    <h4 className="font-semibold text-yellow-600 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Missing Prerequisites
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {loadAnalysis.prerequisites.missing.map((prereq: string) => (
                        <span key={prereq} className="px-2 py-1 bg-yellow-500/20 rounded text-sm">
                          {prereq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Accept Warning Checkbox (for high load) */}
                {loadAnalysis.analysis.warningLevel !== 'none' && (
                  <label className="flex items-center gap-3 mb-6 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={acceptedWarning}
                      onChange={(e) => setAcceptedWarning(e.target.checked)}
                      className="w-5 h-5 rounded border-2"
                    />
                    <span className="text-sm">
                      I understand the cognitive load implications and want to proceed anyway
                    </span>
                  </label>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowLoadWarning(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleEnroll}
                    disabled={enrolling || (loadAnalysis.analysis.warningLevel !== 'none' && !acceptedWarning)}
                    className="flex-1"
                  >
                    {enrolling ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enrolling...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Confirm Enrollment
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Course Modules */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Course Curriculum
            </h2>
            
            {course.modules?.map((module: any, index: number) => (
              <div key={index} className="bg-card border rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleModule(module.week)}
                  className="w-full p-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                      {module.week}
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">{module.topic}</div>
                      <div className="text-sm text-muted-foreground">{module.hours} hours</div>
                    </div>
                  </div>
                  {expandedModules.has(module.week) ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
                
                {expandedModules.has(module.week) && (
                  <div className="px-4 pb-4 border-t">
                    {/* Learning Objectives */}
                    {module.learningObjectives?.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-semibold text-muted-foreground mb-2">Learning Objectives</h4>
                        <ul className="space-y-1">
                          {module.learningObjectives.map((obj: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {/* Practice Projects */}
                    {module.practiceProjects?.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-semibold text-muted-foreground mb-2">Practice Projects</h4>
                        <ul className="space-y-1">
                          {module.practiceProjects.map((proj: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <Code className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                              {proj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Sidebar - Resources & SkillTwin Impact */}
          <div className="space-y-6">
            {/* SkillTwin Impact */}
            {skillImpacts.length > 0 && (
              <div className="bg-card border rounded-xl p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  SkillTwin Impact
                </h3>
                <div className="space-y-3">
                  {skillImpacts.map(([skill, impact]) => (
                    <div key={skill} className="flex items-center justify-between">
                      <span className="text-sm">{skill}</span>
                      <span className="px-2 py-1 bg-green-500/10 text-green-600 text-sm font-semibold rounded">
                        +{impact as number}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Resources */}
            {course.resources?.length > 0 && (
              <div className="bg-card border rounded-xl p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary" />
                  Resources
                </h3>
                <div className="space-y-3">
                  {course.resources.map((resource: any, index: number) => {
                    const Icon = resourceIcons[resource.type] || FileText;
                    return (
                      <a
                        key={index}
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                      >
                        <Icon className="w-5 h-5 text-muted-foreground mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm group-hover:text-primary transition-colors truncate">
                            {resource.title}
                          </div>
                          {resource.duration && (
                            <div className="text-xs text-muted-foreground">{resource.duration}</div>
                          )}
                        </div>
                        <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quizzes Section - Only show if enrolled */}
            {enrollment && quizzes.length > 0 && (
              <div className="bg-card border rounded-xl p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-primary" />
                  Practice Quizzes
                </h3>
                <div className="space-y-3">
                  {quizzes.map((quiz: any) => (
                    <div
                      key={quiz._id}
                      onClick={() => navigate(`/quiz/${quiz._id}`)}
                      className="p-4 rounded-lg border hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium group-hover:text-primary transition-colors">
                            {quiz.title}
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {quiz.questions?.length || 0} questions • {quiz.timeLimit}min
                          </div>
                        </div>
                        {quiz.bestScore > 0 && (
                          <div className={cn(
                            "px-2 py-1 rounded text-xs font-semibold",
                            quiz.bestScore >= quiz.passingScore
                              ? 'bg-green-500/10 text-green-600'
                              : 'bg-yellow-500/10 text-yellow-600'
                          )}>
                            {quiz.bestScore}%
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Target className="w-3 h-3" />
                        Pass: {quiz.passingScore}%
                        {quiz.attemptCount > 0 && (
                          <>
                            <span className="mx-1">•</span>
                            {quiz.attemptCount} attempt{quiz.attemptCount !== 1 ? 's' : ''}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {course.tags?.length > 0 && (
              <div className="bg-card border rounded-xl p-6">
                <h3 className="font-bold mb-4">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {course.tags.map((tag: string) => (
                    <span key={tag} className="px-3 py-1 bg-muted text-muted-foreground text-sm rounded-full">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
