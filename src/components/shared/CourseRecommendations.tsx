import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { courseApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BookOpen, 
  Clock, 
  Users, 
  Sparkles, 
  ChevronRight, 
  Loader2,
  Target,
  TrendingUp,
  Lightbulb
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CourseRecommendation {
  course: {
    _id: string;
    title: string;
    slug: string;
    description: string;
    category: string;
    difficulty: string;
    estimatedHours: number;
    weeklyCommitment: number;
    durationWeeks: number;
    enrolledCount: number;
    tags: string[];
    thumbnailUrl?: string;
  };
  score: number;
  reasons: string[];
  matchedSkills: string[];
}

interface CourseRecommendationsProps {
  className?: string;
  maxItems?: number;
  compact?: boolean;
}

export function CourseRecommendations({ 
  className, 
  maxItems = 3,
  compact = false 
}: CourseRecommendationsProps) {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<CourseRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [basedOn, setBasedOn] = useState<{
    targetRole: string;
    skillsFromRoadmap: string[];
    experienceLevel: string;
  } | null>(null);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await courseApi.getRecommendations();
      if (response.success) {
        setRecommendations(response.data.recommendations.slice(0, maxItems));
        setBasedOn(response.data.basedOn);
      }
    } catch (err: any) {
      console.error('Error fetching recommendations:', err);
      setError('Could not load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-500/10 text-green-600 border-green-500/30';
      case 'intermediate': return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30';
      case 'advanced': return 'bg-red-500/10 text-red-600 border-red-500/30';
      default: return 'bg-gray-500/10 text-gray-600 border-gray-500/30';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'data-science': return '📊';
      case 'ai-ml': return '🤖';
      case 'coding': return '💻';
      case 'devops': return '🔧';
      case 'mobile': return '📱';
      case 'design': return '🎨';
      case 'business': return '📈';
      default: return '📚';
    }
  };

  if (loading) {
    return (
      <Card className={cn("", className)}>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
          <span className="text-muted-foreground">Finding courses for you...</span>
        </CardContent>
      </Card>
    );
  }

  if (error || recommendations.length === 0) {
    return (
      <Card className={cn("", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Course Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {error || 'Complete more of your roadmap to get personalized recommendations!'}
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-3"
            onClick={() => navigate('/courses')}
          >
            Browse All Courses
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Format role name for display
  const formatRoleName = (role: string) => {
    if (!role) return '';
    return role
      .replace(/-/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  };

  return (
    <Card className={cn("", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Recommended for You
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => navigate('/courses')}
          >
            View All
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        {basedOn?.targetRole && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Target className="w-3 h-3" />
            Based on your {formatRoleName(basedOn.targetRole)} career path
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {recommendations.map((rec, index) => (
          <div
            key={rec.course._id}
            className={cn(
              "group p-3 rounded-lg border bg-card hover:bg-accent/50 cursor-pointer transition-all",
              index === 0 && "ring-2 ring-primary/20 bg-primary/5"
            )}
            onClick={() => navigate(`/courses/${rec.course.slug}`)}
          >
            <div className="flex items-start gap-3">
              {/* Course Icon */}
              <div className="text-2xl">
                {getCategoryIcon(rec.course.category)}
              </div>
              
              <div className="flex-1 min-w-0">
                {/* Title Row */}
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-medium text-sm line-clamp-1 group-hover:text-primary transition-colors">
                    {rec.course.title}
                  </h4>
                  {index === 0 && (
                    <Badge variant="default" className="shrink-0 text-xs">
                      Best Match
                    </Badge>
                  )}
                </div>
                
                {/* Meta Info */}
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <Badge variant="outline" className={cn("text-xs py-0", getDifficultyColor(rec.course.difficulty))}>
                    {rec.course.difficulty}
                  </Badge>
                  <span className="flex items-center gap-0.5">
                    <Clock className="w-3 h-3" />
                    {rec.course.durationWeeks}w
                  </span>
                  <span className="flex items-center gap-0.5">
                    <Users className="w-3 h-3" />
                    {rec.course.enrolledCount}
                  </span>
                </div>
                
                {/* Reasons */}
                {!compact && rec.reasons.length > 0 && (
                  <div className="mt-2 space-y-0.5">
                    {rec.reasons.slice(0, 2).map((reason, i) => (
                      <p key={i} className="text-xs text-muted-foreground flex items-center gap-1">
                        <Lightbulb className="w-3 h-3 text-yellow-500 shrink-0" />
                        <span className="line-clamp-1">{reason}</span>
                      </p>
                    ))}
                  </div>
                )}
                
                {/* Matched Skills */}
                {rec.matchedSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {rec.matchedSkills.slice(0, 3).map(skill => (
                      <Badge 
                        key={skill} 
                        variant="secondary" 
                        className="text-xs py-0 px-1.5 bg-primary/10 text-primary"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Arrow */}
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </div>
          </div>
        ))}
        
        {/* Skills From Roadmap */}
        {basedOn?.skillsFromRoadmap && basedOn.skillsFromRoadmap.length > 0 && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Skills from your roadmap:
            </p>
            <div className="flex flex-wrap gap-1">
              {basedOn.skillsFromRoadmap.slice(0, 5).map(skill => (
                <Badge key={skill} variant="outline" className="text-xs py-0">
                  {skill}
                </Badge>
              ))}
              {basedOn.skillsFromRoadmap.length > 5 && (
                <Badge variant="outline" className="text-xs py-0">
                  +{basedOn.skillsFromRoadmap.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CourseRecommendations;
