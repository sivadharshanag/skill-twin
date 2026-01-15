import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { 
  BookOpen, Clock, TrendingUp, Filter, Search, 
  Code, Briefcase, Brain, Server, Smartphone, Palette,
  Loader2, RefreshCw, GraduationCap, Sparkles
} from 'lucide-react';
import { api } from '../lib/api';
import { cn } from '@/lib/utils';

const categoryIcons = {
  'coding': Code,
  'tech': Server,
  'business': Briefcase,
  'ai-ml': Brain,
  'devops': Server,
  'mobile': Smartphone,
  'design': Palette,
  'data-science': TrendingUp
};

const difficultyColors = {
  'beginner': 'text-green-500 bg-green-500/10',
  'intermediate': 'text-yellow-500 bg-yellow-500/10',
  'advanced': 'text-red-500 bg-red-500/10'
};

export default function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCourses();
    fetchCategories();
  }, [selectedCategory, selectedDifficulty, searchQuery]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedDifficulty !== 'all') params.append('difficulty', selectedDifficulty);
      if (searchQuery) params.append('search', searchQuery);
      
      console.log('Fetching courses with params:', params.toString());
      const response = await api.get(`/courses?${params.toString()}`);
      console.log('Courses response:', response);
      
      if (response.success && response.data) {
        console.log('Setting courses:', response.data.length);
        setCourses(response.data);
      } else {
        console.warn('Unexpected response format:', response);
        setCourses([]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      setError('Failed to load courses. Please try again later.');
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/courses/categories');
      setCategories(response.data.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    }
  };

  const CourseCard = ({ course }) => {
    const Icon = categoryIcons[course.category] || BookOpen;
    const skillImpacts = course.skillTwinImpact ? Object.entries(course.skillTwinImpact).slice(0, 3) : [];

    return (
      <div 
        onClick={() => navigate(`/courses/${course.slug}`)}
        className="group bg-card border rounded-3xl p-6 hover:shadow-2xl hover:border-primary/50 transition-all duration-300 cursor-pointer transform hover:-translate-y-2"
      >
        {/* Thumbnail */}
        <div className="relative h-48 mb-4 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
          {course.thumbnailUrl ? (
            <img 
              src={course.thumbnailUrl} 
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Icon className="w-20 h-20 text-primary/30" />
            </div>
          )}
          
          {/* Difficulty Badge */}
          <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold ${difficultyColors[course.difficulty]} backdrop-blur-sm`}>
            {course.difficulty}
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xl font-bold group-hover:text-primary transition-colors line-clamp-2">
              {course.title}
            </h3>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
              {course.description}
            </p>
          </div>

          {/* Course Info */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>{course.weeklyCommitment}hrs/week</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <BookOpen className="w-4 h-4" />
              <span>{course.durationWeeks} weeks</span>
            </div>
          </div>

          {/* Skill Impact Preview */}
          {skillImpacts.length > 0 && (
            <div className="pt-3 border-t">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-xs font-semibold text-muted-foreground">SkillTwin Impact:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {skillImpacts.map(([skill, impact]) => (
                  <div key={skill as string} className="px-2 py-1 bg-green-500/10 text-green-600 text-xs rounded-full">
                    {(skill as string).replace(/([A-Z])/g, ' $1').trim()}: +{impact as number}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {course.tags?.slice(0, 3).map(tag => (
              <span key={tag} className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-md">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header with Hero */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-xl">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Adaptive Knowledge Tracks</h1>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                <span>Intelligent learning that knows <em>when</em> you're ready</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-8 space-y-4">
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search courses, skills, topics..."
              value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border rounded-xl bg-background focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        {/* Category and Difficulty Filters */}
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="text-sm font-medium mb-2 flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-background"
            >
              <option value="all">All Categories</option>
              <option value="coding">Coding</option>
              <option value="tech">Tech</option>
              <option value="business">Business</option>
              <option value="ai-ml">AI/ML</option>
              <option value="devops">DevOps</option>
              <option value="mobile">Mobile</option>
              <option value="data-science">Data Science</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Difficulty</label>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-background"
            >
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>
      </div>

      {/* Course Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-96 bg-muted/20 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-20">
          <BookOpen className="w-20 h-20 text-red-500 mx-auto mb-4" />
          <h3 className="text-2xl font-semibold mb-2 text-red-600">Error Loading Courses</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button 
            onClick={fetchCourses}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            Try Again
          </button>
        </div>
      ) : !courses || courses.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-20 h-20 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-2xl font-semibold mb-2">No courses found</h3>
          <p className="text-muted-foreground">Try adjusting your filters or search query</p>
        </div>
      ) : (
        <>
          <div className="mb-4 text-sm text-muted-foreground">
            Showing {courses.length} course{courses.length !== 1 ? 's' : ''}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map(course => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        </>
      )}
      </div>
    </MainLayout>
  );
}
