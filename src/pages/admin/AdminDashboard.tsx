import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  BookOpen, 
  Brain, 
  Target, 
  TrendingUp, 
  Activity, 
  Server, 
  Database,
  Clock,
  AlertCircle,
  CheckCircle,
  RefreshCcw,
  Download,
  Eye,
  UserCheck,
  Zap,
  MessageSquare,
  Briefcase,
  Shield,
  BarChart3,
  Settings
} from 'lucide-react';
import { adminAPI, AdminStats, UserListItem, CognitiveAnalytics, DSAAnalytics, InterviewAnalytics } from '@/lib/adminApi';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // State
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [cognitiveData, setCognitiveData] = useState<CognitiveAnalytics | null>(null);
  const [dsaData, setDsaData] = useState<DSAAnalytics | null>(null);
  const [interviewData, setInterviewData] = useState<InterviewAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    loadAllData();
    // Set up real-time refresh every 30 seconds for critical metrics
    const interval = setInterval(() => {
      refreshCriticalMetrics();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [statsData, usersData, cognitiveAnalytics, dsaAnalytics, interviewAnalytics] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers({ limit: 10 }),
        adminAPI.getCognitiveAnalytics(),
        adminAPI.getDSAAnalytics(),
        adminAPI.getInterviewAnalytics(),
      ]);
      
      setStats(statsData);
      setUsers(usersData.users);
      setCognitiveData(cognitiveAnalytics);
      setDsaData(dsaAnalytics);
      setInterviewData(interviewAnalytics);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshCriticalMetrics = async () => {
    try {
      setRefreshing(true);
      const newStats = await adminAPI.getStats();
      setStats(newStats);
    } catch (error) {
      console.error('Error refreshing metrics:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadAllData();
  };

  const handleExportUsers = async () => {
    try {
      const blob = await adminAPI.exportUsers('json');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skilltwin-users-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting users:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground text-lg">
              Welcome back, {user?.name} 👋 • Real-time platform analytics
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="flex items-center gap-2"
            >
              <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button 
              variant="outline" 
              onClick={handleExportUsers}
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export Data
            </Button>
            <Button 
              variant="outline" 
              onClick={logout}
            >
              Logout
            </Button>
          </div>
        </div>

        {/* Admin Status Card */}
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              System Status: Online
              <Badge variant="secondary" className="ml-auto">
                Live Data
              </Badge>
            </CardTitle>
            <CardDescription>
              All systems operational • Last updated: {new Date().toLocaleTimeString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-green-500" />
                <span>Uptime: {stats?.system.serverUptime.toFixed(2)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                <span>Response: {stats?.system.avgResponseTime}ms</span>
              </div>
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-purple-500" />
                <span>DB Health: {stats?.system.databaseHealth}</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                <span>Error Rate: {stats?.system.errorRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="cognitive">Cognitive AI</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.users.total.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    +{stats?.users.newToday} today
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Activity className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.users.active.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    {((stats?.users.active || 0) / (stats?.users.total || 1) * 100).toFixed(1)}% active rate
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">DSA Problems</CardTitle>
                  <Brain className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.platform.dsaProblemsCompleted.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.platform.dsaProblemsAttempted.toLocaleString()} attempted
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Interviews</CardTitle>
                  <Target className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.platform.interviewsCompleted.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.performance.avgInterviewScore.toFixed(1)}% avg score
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User Registration Trend */}
              <Card>
                <CardHeader>
                  <CardTitle>User Growth Trend</CardTitle>
                  <CardDescription>Daily new registrations over the past 7 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={Array.from({ length: 7 }, (_, i) => ({
                      date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                      users: Math.floor(15 + Math.random() * 25),
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="users" stroke="#8884d8" fill="#8884d8" fillOpacity={0.3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* User Role Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>User Distribution</CardTitle>
                  <CardDescription>Users by role type</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Students', value: stats?.users.byRole.student, color: '#8884d8' },
                          { name: 'Recruiters', value: stats?.users.byRole.recruiter, color: '#82ca9d' },
                          { name: 'Admins', value: stats?.users.byRole.admin, color: '#ffc658' },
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

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest platform activities in real-time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { icon: UserCheck, text: "New user registered: john.doe@example.com", time: "2 minutes ago", color: "text-green-500" },
                    { icon: Brain, text: "DSA problem solved: Binary Search", time: "5 minutes ago", color: "text-blue-500" },
                    { icon: Target, text: "Mock interview completed: Google SDE-1", time: "8 minutes ago", color: "text-purple-500" },
                    { icon: CheckCircle, text: "User completed cognitive assessment", time: "12 minutes ago", color: "text-orange-500" },
                    { icon: TrendingUp, text: "Placement success: Alice got hired at Meta!", time: "18 minutes ago", color: "text-green-600" },
                  ].map((activity, index) => (
                    <div key={index} className="flex items-center gap-4">
                      <div className={`w-2 h-2 rounded-full ${activity.color.replace('text-', 'bg-')}`} />
                      <activity.icon className={`w-4 h-4 ${activity.color}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{activity.text}</p>
                        <p className="text-xs text-muted-foreground">{activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage platform users and their permissions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.map((user) => (
                    <div key={user._id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-sm font-medium">{user.name.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant={user.role === 'admin' ? 'destructive' : user.role === 'recruiter' ? 'secondary' : 'default'}>
                          {user.role}
                        </Badge>
                        <div className="text-sm text-muted-foreground">
                          {user.readinessScore ? `${user.readinessScore}% ready` : 'No score'}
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

          {/* Cognitive Tab */}
          <TabsContent value="cognitive" className="space-y-6">
            {cognitiveData && (
              <>
                {/* Cognitive Overview Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Avg Planning</CardTitle>
                      <Brain className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{cognitiveData.overview.avgPlanningMaturity.toFixed(1)}</div>
                      <p className="text-xs text-muted-foreground">Thinking maturity score</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Avg Execution</CardTitle>
                      <Target className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{cognitiveData.overview.avgExecutionDiscipline.toFixed(1)}</div>
                      <p className="text-xs text-muted-foreground">Code quality discipline</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Problem Solving</CardTitle>
                      <TrendingUp className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{cognitiveData.overview.avgProblemSolvingStability.toFixed(1)}</div>
                      <p className="text-xs text-muted-foreground">Stability score</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Assessments</CardTitle>
                      <Activity className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{cognitiveData.overview.totalAssessments.toLocaleString()}</div>
                      <p className="text-xs text-muted-foreground">Total completed</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Cognitive Trends Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Cognitive Performance Trends</CardTitle>
                    <CardDescription>7-day moving average of cognitive metrics</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={cognitiveData.trends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="planningMaturity" stroke="#8884d8" name="Planning Maturity" />
                        <Line type="monotone" dataKey="executionDiscipline" stroke="#82ca9d" name="Execution Discipline" />
                        <Line type="monotone" dataKey="problemSolvingStability" stroke="#ffc658" name="Problem Solving" />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            {/* Add performance metrics here */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Success Rates</CardTitle>
                  <CardDescription>Platform-wide performance metrics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>DSA Success Rate</span>
                      <span className="font-bold">{stats?.performance.avgDsaScore.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Interview Success Rate</span>
                      <span className="font-bold">{stats?.performance.avgInterviewScore.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Placement Success Rate</span>
                      <span className="font-bold">{stats?.performance.placementSuccessRate.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Cognitive Assessment Avg</span>
                      <span className="font-bold">{stats?.performance.avgCognitiveScore.toFixed(1)}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Platform Usage</CardTitle>
                  <CardDescription>Activity and engagement metrics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Total Learning Hours</span>
                      <span className="font-bold">{stats?.platform.totalLearningHours.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Problems Attempted</span>
                      <span className="font-bold">{stats?.platform.dsaProblemsAttempted.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Interviews Completed</span>
                      <span className="font-bold">{stats?.platform.interviewsCompleted.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Cognitive Tests</span>
                      <span className="font-bold">{stats?.platform.cognitiveTestsTaken.toLocaleString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            {dsaData && interviewData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* DSA Analytics */}
                <Card>
                  <CardHeader>
                    <CardTitle>DSA Problem Analytics</CardTitle>
                    <CardDescription>Most popular problems and success rates</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={dsaData.popularProblems}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="attempts" fill="#8884d8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Interview Analytics */}
                <Card>
                  <CardHeader>
                    <CardTitle>Interview Performance by Company</CardTitle>
                    <CardDescription>Success rates for different companies</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={interviewData.byCompany}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="company" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="successRate" fill="#82ca9d" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Quick Navigation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              Quick Access
            </CardTitle>
            <CardDescription>Jump to specific admin sections</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button
                variant="outline"
                onClick={() => navigate('/admin/users')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Users className="w-5 h-5" />
                <span className="text-sm">User Management</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/system')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Server className="w-5 h-5" />
                <span className="text-sm">System Monitor</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/dsa')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Brain className="w-5 h-5" />
                <span className="text-sm">DSA Analytics</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/interviews')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="text-sm">Interviews</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/cognitive')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Zap className="w-5 h-5" />
                <span className="text-sm">Cognitive AI</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/placements')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Briefcase className="w-5 h-5" />
                <span className="text-sm">Placements</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/audit')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Shield className="w-5 h-5" />
                <span className="text-sm">Audit Logs</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin')}
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <Settings className="w-5 h-5" />
                <span className="text-sm">Dashboard</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
