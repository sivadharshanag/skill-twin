import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { recruiterApi } from '@/lib/api';
import {
  Briefcase,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Loader2,
  Plus,
  Eye,
  Calendar
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface DashboardStats {
  totalJobs: number;
  totalApplicants: number;
  selectedCount: number;
  rejectedCount: number;
  reviewingCount: number;
  pendingCount: number;
  avgScore: number;
}

interface RecentApplication {
  id: string;
  applicantName: string;
  applicantEmail: string;
  jobTitle: string;
  status: string;
  score: number;
  appliedAt: string;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalJobs: 0,
    totalApplicants: 0,
    selectedCount: 0,
    rejectedCount: 0,
    reviewingCount: 0,
    pendingCount: 0,
    avgScore: 0,
  });
  const [recentApplications, setRecentApplications] = useState<RecentApplication[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user?._id) return;
    
    try {
      setIsLoading(true);
      const response = await recruiterApi.getDashboard(user._id);
      if (response) {
        setStats(response.stats);
        setRecentApplications(response.recentApplications || []);
      }
    } catch (error: any) {
      console.error('Dashboard error:', error);
      // Set empty state on error
      setStats({
        totalJobs: 0,
        totalApplicants: 0,
        selectedCount: 0,
        rejectedCount: 0,
        reviewingCount: 0,
        pendingCount: 0,
        avgScore: 0,
      });
      setRecentApplications([]);
    } finally {
      setIsLoading(false);
    }
  };

  const statsCards = [
    { label: 'Jobs Posted', value: stats.totalJobs.toString(), icon: Briefcase, color: 'bg-primary' },
    { label: 'Total Applicants', value: stats.totalApplicants.toString(), icon: Users, color: 'bg-blue-500' },
    { label: 'Selected', value: stats.selectedCount.toString(), icon: CheckCircle2, color: 'bg-green-500' },
    { label: 'Under Review', value: stats.reviewingCount.toString(), icon: Clock, color: 'bg-yellow-500' },
  ];

  const pipelineData = [
    { name: 'Pending', value: stats.pendingCount, color: '#3b82f6' },
    { name: 'Reviewing', value: stats.reviewingCount, color: '#f59e0b' },
    { name: 'Selected', value: stats.selectedCount, color: '#10b981' },
    { name: 'Rejected', value: stats.rejectedCount, color: '#ef4444' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-blue-500/10 text-blue-700 border-blue-500/20';
      case 'reviewing': case 'under_review': return 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20';
      case 'selected': case 'hired': return 'bg-green-500/10 text-green-700 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-700 border-red-500/20';
      case 'interview': return 'bg-purple-500/10 text-purple-700 border-purple-500/20';
      default: return 'bg-gray-500/10 text-gray-700 border-gray-500/20';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Welcome back, {user?.name?.split(' ')[0]}!
            </h1>
            <p className="text-muted-foreground">
              Here's what's happening with your recruitment pipeline.
            </p>
          </div>
          <Link to="/recruiter/jobs">
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Post New Job
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsCards.map((stat) => (
            <Card key={stat.label} className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", stat.color)}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pipeline & Recent Activity Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pipeline Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Candidate Pipeline</CardTitle>
              <CardDescription>Distribution of candidates by status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pipelineData.map((item) => (
                  <div key={item.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{item.name}</span>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${stats.totalApplicants > 0 ? (item.value / stats.totalApplicants) * 100 : 0}%`,
                          backgroundColor: item.color
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Average AI Score</span>
                  <span className="text-lg font-bold text-primary">{stats.avgScore}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Applications */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Recent Applications</CardTitle>
                <CardDescription>Latest candidates across all jobs</CardDescription>
              </div>
              <Link to="/recruiter/applications">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentApplications.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No applications yet</p>
                  <p className="text-sm">Post a job to start receiving applications</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentApplications.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-primary font-semibold">
                            {app.applicantName.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{app.applicantName}</p>
                          <p className="text-sm text-muted-foreground">{app.jobTitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-medium text-primary">{app.score}%</p>
                          <p className="text-xs text-muted-foreground">{formatDate(app.appliedAt)}</p>
                        </div>
                        <Badge className={getStatusColor(app.status)}>
                          {app.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* AI Insights */}
        <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground mb-1">AI Recruitment Insights</h3>
                <p className="text-muted-foreground text-sm">
                  {stats.pendingCount > 5
                    ? `You have ${stats.pendingCount} pending applications. Consider reviewing top candidates with AI scores above 75% first for efficient hiring.`
                    : stats.totalApplicants === 0
                    ? "Start by posting a job to attract candidates. Our AI will automatically evaluate and rank applicants based on skill match."
                    : `Your average candidate score is ${stats.avgScore}%. ${stats.avgScore >= 70 ? 'Great quality applicants!' : 'Consider refining job requirements to attract better matches.'}`
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/recruiter/jobs">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Briefcase className="w-6 h-6 text-blue-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Manage Jobs</h3>
                    <p className="text-sm text-muted-foreground">Create, edit, and close job postings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          
          <Link to="/recruiter/applications">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                    <Users className="w-6 h-6 text-green-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Review Applicants</h3>
                    <p className="text-sm text-muted-foreground">View and evaluate candidates</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          
          <Link to="/recruiter/profile">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-purple-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Company Profile</h3>
                    <p className="text-sm text-muted-foreground">Update company information</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
};

export default RecruiterDashboard;
