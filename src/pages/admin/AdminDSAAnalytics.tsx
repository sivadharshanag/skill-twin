import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Code, 
  TrendingUp, 
  Clock, 
  Target, 
  Award, 
  Users, 
  BarChart3,
  PieChart,
  Activity,
  RefreshCcw,
  Download,
  BookOpen,
  Zap
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart as RechartsPieChart,
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { adminAPI, DSAAnalytics } from '@/lib/adminApi';

const DIFFICULTY_COLORS = {
  easy: '#10b981',
  medium: '#f59e0b', 
  hard: '#ef4444'
};

const AdminDSAAnalytics: React.FC = () => {
  const [dsaData, setDsaData] = useState<DSAAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    loadDSAData();
  }, []);

  const loadDSAData = async () => {
    try {
      setRefreshing(true);
      const data = await adminAPI.getDSAAnalytics();
      setDsaData(data);
    } catch (error) {
      console.error('Failed to load DSA analytics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const exportData = () => {
    if (dsaData) {
      const dataStr = JSON.stringify(dsaData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dsa-analytics-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!dsaData) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <Code className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No DSA Analytics Data</h3>
          <Button onClick={loadDSAData}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">DSA Analytics</h1>
          <p className="text-gray-500 mt-1">Data Structures & Algorithms performance insights</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={loadDSAData}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportData}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Key Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Problems</CardTitle>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dsaData.problemStats.totalProblems.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {dsaData.problemStats.totalAttempts.toLocaleString()} attempts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <Target className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dsaData.problemStats.avgCompletionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Platform average
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Most Popular</CardTitle>
            <TrendingUp className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">{dsaData.popularProblems[0]?.name || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">
              {dsaData.popularProblems[0]?.attempts || 0} attempts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Solve Time</CardTitle>
            <Clock className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dsaData.popularProblems.length > 0 
                ? Math.round(dsaData.popularProblems.reduce((acc, p) => acc + p.avgTime, 0) / dsaData.popularProblems.length)
                : 0
              }m
            </div>
            <p className="text-xs text-muted-foreground">
              Average across all problems
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="problems">Popular Problems</TabsTrigger>
          <TabsTrigger value="trends">Progress Trends</TabsTrigger>
          <TabsTrigger value="difficulty">Difficulty Analysis</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Difficulty Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-blue-500" />
                  Difficulty Distribution
                </CardTitle>
                <CardDescription>Problem attempts by difficulty level</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <pie
                        data={[
                          { name: 'Easy', value: dsaData.problemStats.difficultyDistribution.easy, color: DIFFICULTY_COLORS.easy },
                          { name: 'Medium', value: dsaData.problemStats.difficultyDistribution.medium, color: DIFFICULTY_COLORS.medium },
                          { name: 'Hard', value: dsaData.problemStats.difficultyDistribution.hard, color: DIFFICULTY_COLORS.hard }
                        ]}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {[
                          { name: 'Easy', value: dsaData.problemStats.difficultyDistribution.easy, color: DIFFICULTY_COLORS.easy },
                          { name: 'Medium', value: dsaData.problemStats.difficultyDistribution.medium, color: DIFFICULTY_COLORS.medium },
                          { name: 'Hard', value: dsaData.problemStats.difficultyDistribution.hard, color: DIFFICULTY_COLORS.hard }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* User Progress Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-green-500" />
                  Recent Progress Trend
                </CardTitle>
                <CardDescription>Problems solved over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dsaData.userProgress}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <YAxis />
                      <Tooltip 
                        labelFormatter={(value) => new Date(value).toLocaleDateString()}
                        formatter={(value, name) => [value, name === 'problemsSolved' ? 'Problems Solved' : 'Avg Score']}
                      />
                      <Area
                        type="monotone"
                        dataKey="problemsSolved"
                        stackId="1"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Popular Problems Tab */}
        <TabsContent value="problems" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-yellow-500" />
                Most Popular Problems
              </CardTitle>
              <CardDescription>Top problems by attempt count and success rate</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dsaData.popularProblems.map((problem, index) => (
                  <div
                    key={problem.name}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-medium">{problem.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {problem.attempts.toLocaleString()} attempts
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <div>
                        <p className="text-sm font-medium">Success Rate</p>
                        <Badge 
                          variant={problem.successRate >= 70 ? "default" : problem.successRate >= 40 ? "secondary" : "destructive"}
                        >
                          {problem.successRate.toFixed(1)}%
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Avg Time</p>
                        <p className="text-sm text-muted-foreground">{problem.avgTime}min</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                Progress Trends
              </CardTitle>
              <CardDescription>User progress and performance over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dsaData.userProgress}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      formatter={(value, name) => [
                        name === 'problemsSolved' ? value : `${value}%`,
                        name === 'problemsSolved' ? 'Problems Solved' : 'Average Score'
                      ]}
                    />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="problemsSolved"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Problems Solved"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="avgScore"
                      stroke="#10b981"
                      strokeWidth={2}
                      name="Average Score"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Difficulty Analysis Tab */}
        <TabsContent value="difficulty" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Easy Problems */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  Easy Problems
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {dsaData.problemStats.difficultyDistribution.easy}
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {((dsaData.problemStats.difficultyDistribution.easy / dsaData.problemStats.totalAttempts) * 100).toFixed(1)}% of attempts
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Avg Success Rate:</span>
                    <span className="font-medium">85-95%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Avg Time:</span>
                    <span className="font-medium">15-25min</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Medium Problems */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  Medium Problems
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-600 mb-2">
                  {dsaData.problemStats.difficultyDistribution.medium}
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {((dsaData.problemStats.difficultyDistribution.medium / dsaData.problemStats.totalAttempts) * 100).toFixed(1)}% of attempts
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Avg Success Rate:</span>
                    <span className="font-medium">60-75%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Avg Time:</span>
                    <span className="font-medium">30-45min</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Hard Problems */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  Hard Problems
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600 mb-2">
                  {dsaData.problemStats.difficultyDistribution.hard}
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {((dsaData.problemStats.difficultyDistribution.hard / dsaData.problemStats.totalAttempts) * 100).toFixed(1)}% of attempts
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Avg Success Rate:</span>
                    <span className="font-medium">35-50%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Avg Time:</span>
                    <span className="font-medium">60-90min</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDSAAnalytics;
