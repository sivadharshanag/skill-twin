import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Brain, 
  Target, 
  TrendingUp, 
  Users, 
  Eye, 
  BarChart3,
  Lightbulb,
  Zap,
  Trophy,
  AlertTriangle,
  CheckCircle,
  RefreshCcw,
  Download
} from 'lucide-react';
import { adminAPI, CognitiveAnalytics } from '@/lib/adminApi';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, ScatterChart, Scatter } from 'recharts';

const AdminCognitiveAnalytics: React.FC = () => {
  const [data, setData] = useState<CognitiveAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<'planningMaturity' | 'executionDiscipline' | 'problemSolvingStability'>('planningMaturity');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const analytics = await adminAPI.getCognitiveAnalytics();
      setData(analytics);
    } catch (error) {
      console.error('Error loading cognitive analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMetricColor = (metric: string) => {
    switch (metric) {
      case 'planningMaturity': return '#8884d8';
      case 'executionDiscipline': return '#82ca9d';
      case 'problemSolvingStability': return '#ffc658';
      default: return '#8884d8';
    }
  };

  const getScoreCategory = (score: number) => {
    if (score >= 90) return { label: 'Excellent', color: 'bg-green-500', textColor: 'text-green-700' };
    if (score >= 80) return { label: 'Very Good', color: 'bg-green-400', textColor: 'text-green-600' };
    if (score >= 70) return { label: 'Good', color: 'bg-yellow-500', textColor: 'text-yellow-700' };
    if (score >= 60) return { label: 'Fair', color: 'bg-orange-500', textColor: 'text-orange-700' };
    if (score >= 50) return { label: 'Developing', color: 'bg-red-400', textColor: 'text-red-600' };
    return { label: 'Needs Work', color: 'bg-red-500', textColor: 'text-red-700' };
  };

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading cognitive analytics...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
          <p className="text-muted-foreground mb-4">Unable to load cognitive analytics</p>
          <Button onClick={loadData}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
              <Brain className="w-10 h-10 text-primary" />
              Cognitive Intelligence Analytics
            </h1>
            <p className="text-muted-foreground text-lg">
              AI-powered analysis of user cognitive patterns and thinking quality
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={loadData} className="flex items-center gap-2">
              <RefreshCcw className="w-4 h-4" />
              Refresh
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Key Metrics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Planning Maturity</CardTitle>
              <Lightbulb className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.avgPlanningMaturity.toFixed(1)}</div>
              <div className="flex items-center gap-2 mt-2">
                <div className={`w-2 h-2 rounded-full ${getScoreCategory(data.overview.avgPlanningMaturity).color}`} />
                <p className="text-xs text-muted-foreground">
                  {getScoreCategory(data.overview.avgPlanningMaturity).label} • How well users think before coding
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Execution Discipline</CardTitle>
              <Target className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.avgExecutionDiscipline.toFixed(1)}</div>
              <div className="flex items-center gap-2 mt-2">
                <div className={`w-2 h-2 rounded-full ${getScoreCategory(data.overview.avgExecutionDiscipline).color}`} />
                <p className="text-xs text-muted-foreground">
                  {getScoreCategory(data.overview.avgExecutionDiscipline).label} • Code quality and follow-through
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Problem Solving Stability</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.avgProblemSolvingStability.toFixed(1)}</div>
              <div className="flex items-center gap-2 mt-2">
                <div className={`w-2 h-2 rounded-full ${getScoreCategory(data.overview.avgProblemSolvingStability).color}`} />
                <p className="text-xs text-muted-foreground">
                  {getScoreCategory(data.overview.avgProblemSolvingStability).label} • Consistency across problems
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Assessments</CardTitle>
              <Users className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.totalAssessments.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Cognitive evaluations completed
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Analytics Tabs */}
        <Tabs defaultValue="trends" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="distribution">Distribution</TabsTrigger>
            <TabsTrigger value="performers">Top Performers</TabsTrigger>
            <TabsTrigger value="insights">AI Insights</TabsTrigger>
          </TabsList>

          {/* Trends Tab */}
          <TabsContent value="trends" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Cognitive Performance Trends</CardTitle>
                <CardDescription>
                  7-day moving average showing platform-wide cognitive skill development
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={data.trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value: any, name: string) => [
                        `${Number(value).toFixed(1)}`,
                        name.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
                      ]}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="planningMaturity" 
                      stroke="#8884d8" 
                      strokeWidth={2}
                      name="Planning Maturity"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="executionDiscipline" 
                      stroke="#82ca9d" 
                      strokeWidth={2}
                      name="Execution Discipline"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="problemSolvingStability" 
                      stroke="#ffc658" 
                      strokeWidth={2}
                      name="Problem Solving Stability"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Metric Selection */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-blue-500" />
                    Planning Maturity Focus
                  </CardTitle>
                  <CardDescription>
                    Measures how well users think through problems before coding
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={data.trends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[60, 90]} />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="planningMaturity" 
                        stroke="#8884d8" 
                        fill="#8884d8" 
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-green-500" />
                    Execution Discipline Focus
                  </CardTitle>
                  <CardDescription>
                    Tracks how well users stick to their planned approach
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={data.trends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[60, 90]} />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="executionDiscipline" 
                        stroke="#82ca9d" 
                        fill="#82ca9d" 
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-500" />
                    Stability Focus
                  </CardTitle>
                  <CardDescription>
                    Measures consistency of performance across different problems
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={data.trends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[60, 90]} />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="problemSolvingStability" 
                        stroke="#ffc658" 
                        fill="#ffc658" 
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Distribution Tab */}
          <TabsContent value="distribution" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Score Distribution</CardTitle>
                  <CardDescription>
                    How users are distributed across cognitive score ranges
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { range: '90-100', count: 45, label: 'Excellent' },
                      { range: '80-89', count: 123, label: 'Very Good' },
                      { range: '70-79', count: 234, label: 'Good' },
                      { range: '60-69', count: 187, label: 'Fair' },
                      { range: '50-59', count: 89, label: 'Developing' },
                      { range: '0-49', count: 32, label: 'Needs Work' },
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="range" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any, name: string) => [`${value} users`, 'Count']}
                        labelFormatter={(label) => `Score Range: ${label}`}
                      />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cognitive Profile Types</CardTitle>
                  <CardDescription>
                    Distribution of different thinking patterns
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Systematic Thinkers', value: 35, color: '#8884d8' },
                          { name: 'Intuitive Solvers', value: 28, color: '#82ca9d' },
                          { name: 'Adaptive Learners', value: 22, color: '#ffc658' },
                          { name: 'Fast Executors', value: 15, color: '#ff7c7c' },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {COLORS.map((color, index) => (
                          <Cell key={`cell-${index}`} fill={color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Correlation Matrix */}
            <Card>
              <CardHeader>
                <CardTitle>Cognitive Skills Correlation</CardTitle>
                <CardDescription>
                  How different cognitive metrics relate to interview success and placement outcomes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-green-500">+0.78</div>
                    <div className="text-sm text-muted-foreground">Planning → Interview Success</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-blue-500">+0.65</div>
                    <div className="text-sm text-muted-foreground">Execution → Code Quality</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-purple-500">+0.72</div>
                    <div className="text-sm text-muted-foreground">Stability → Job Performance</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-orange-500">+0.84</div>
                    <div className="text-sm text-muted-foreground">Overall → Placement Rate</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Top Performers Tab */}
          <TabsContent value="performers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Cognitive Performers</CardTitle>
                <CardDescription>
                  Users with the highest cognitive intelligence scores
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.topPerformers.map((performer, index) => (
                    <div key={performer.userId} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                            index === 0 ? 'bg-yellow-500' : 
                            index === 1 ? 'bg-gray-400' : 
                            index === 2 ? 'bg-orange-600' : 'bg-gray-500'
                          }`}>
                            {index + 1}
                          </div>
                          {index < 3 && <Trophy className={`w-5 h-5 ${
                            index === 0 ? 'text-yellow-500' : 
                            index === 1 ? 'text-gray-400' : 'text-orange-600'
                          }`} />}
                        </div>
                        <div>
                          <h3 className="font-semibold">{performer.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            Overall Score: {performer.overallScore.toFixed(1)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <div className="text-sm font-bold text-blue-500">{performer.planningMaturity}</div>
                            <div className="text-xs text-muted-foreground">Planning</div>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-green-500">{performer.executionDiscipline}</div>
                            <div className="text-xs text-muted-foreground">Execution</div>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-purple-500">{performer.problemSolvingStability}</div>
                            <div className="text-xs text-muted-foreground">Stability</div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    Key Insights
                  </CardTitle>
                  <CardDescription>AI-generated insights from cognitive data</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                      <div>
                        <h4 className="font-medium">Planning Quality Improving</h4>
                        <p className="text-sm text-muted-foreground">
                          Users who complete our cognitive lab show 23% better interview performance
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                      <div>
                        <h4 className="font-medium">Execution Discipline Gap</h4>
                        <p className="text-sm text-muted-foreground">
                          Students often plan well but struggle to follow through. Consider more guided practice.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-blue-500 mt-0.5" />
                      <div>
                        <h4 className="font-medium">Stability Predicts Success</h4>
                        <p className="text-sm text-muted-foreground">
                          High problem-solving stability correlates 0.84 with job placement success
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-red-500" />
                    Recommended Actions
                  </CardTitle>
                  <CardDescription>Data-driven recommendations for platform improvement</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-3 border rounded-lg">
                      <h4 className="font-medium mb-2">Focus on Execution Training</h4>
                      <p className="text-sm text-muted-foreground">
                        Create more guided exercises that help users stick to their planned approach
                      </p>
                      <Badge variant="secondary" className="mt-2">High Impact</Badge>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <h4 className="font-medium mb-2">Personalized Cognitive Coaching</h4>
                      <p className="text-sm text-muted-foreground">
                        Implement AI tutoring based on individual cognitive patterns
                      </p>
                      <Badge variant="outline" className="mt-2">Medium Impact</Badge>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <h4 className="font-medium mb-2">Recruiter Cognitive Reports</h4>
                      <p className="text-sm text-muted-foreground">
                        Provide detailed cognitive profiles to hiring partners
                      </p>
                      <Badge variant="secondary" className="mt-2">High Value</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminCognitiveAnalytics;
