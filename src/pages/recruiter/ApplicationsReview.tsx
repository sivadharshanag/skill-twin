import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { applicationsApi, jobsApi, Application, Job } from '@/lib/api';
import {
  Search,
  Users,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Loader2,
  Mail,
  Github,
  ExternalLink,
  Filter,
  ChevronDown,
  Sparkles,
  FileText
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'interview', label: 'Interview' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
];

const ApplicationsReview = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterJob, setFilterJob] = useState('all');
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user?._id) return;
    
    try {
      setIsLoading(true);
      const [appsResponse, jobsResponse] = await Promise.all([
        applicationsApi.getByRecruiter(user._id),
        jobsApi.getByRecruiter(user._id)
      ]);
      setApplications(appsResponse || []);
      setJobs(jobsResponse || []);
    } catch (error: any) {
      console.error('Fetch error:', error);
      setApplications([]);
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = 
      app.applicantName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.applicantEmail?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    const matchesJob = filterJob === 'all' || app.jobId === filterJob;
    return matchesSearch && matchesStatus && matchesJob;
  });

  const updateStatus = async (applicationId: string, newStatus: 'pending' | 'under_review' | 'selected' | 'rejected' | 'reviewing' | 'shortlisted' | 'interview' | 'hired', feedback?: string) => {
    try {
      setIsUpdating(true);
      await applicationsApi.updateStatus(applicationId, newStatus, feedback);
      
      setApplications(prev => 
        prev.map(app => 
          app._id === applicationId ? { ...app, status: newStatus } : app
        ) as typeof prev
      );
      
      toast({
        title: 'Status Updated',
        description: `Application status changed to ${newStatus}.`
      });
      
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update status',
        variant: 'destructive'
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-blue-500/10 text-blue-700 border-blue-500/20';
      case 'reviewing': return 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20';
      case 'interview': return 'bg-purple-500/10 text-purple-700 border-purple-500/20';
      case 'selected': return 'bg-green-500/10 text-green-700 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-700 border-red-500/20';
      default: return 'bg-gray-500/10 text-gray-700 border-gray-500/20';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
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

  const getJobTitle = (jobId: string | Job) => {
    if (typeof jobId === 'object' && jobId !== null) {
      return jobId.title || 'Unknown Job';
    }
    const job = jobs.find(j => j._id === jobId);
    return job?.title || 'Unknown Job';
  };

  const viewDetails = (app: Application) => {
    setSelectedApplication(app);
    setIsDialogOpen(true);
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
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Applications Review</h1>
          <p className="text-muted-foreground">Review and manage candidate applications</p>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.filter(a => a.status === 'pending').length}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <Eye className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.filter(a => a.status === 'reviewing').length}</p>
                <p className="text-xs text-muted-foreground">Reviewing</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.filter(a => a.status === 'selected').length}</p>
                <p className="text-xs text-muted-foreground">Selected</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.length}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterJob} onValueChange={setFilterJob}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="All Jobs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Jobs</SelectItem>
                  {jobs.map(job => (
                    <SelectItem key={job._id} value={job._id!}>{job.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Applications List */}
        {filteredApplications.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Applications Found</h3>
              <p className="text-muted-foreground">
                {searchQuery || filterStatus !== 'all' || filterJob !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Applications will appear here when candidates apply'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredApplications.map((app) => (
              <Card key={app._id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xl font-bold text-primary">
                          {app.applicantName?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-foreground">{app.applicantName || 'Unknown'}</h3>
                          <Badge className={getStatusColor(app.status)}>{app.status}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{app.applicantEmail}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Applied for: <span className="font-medium">{getJobTitle(app.jobId)}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      {/* AI Score */}
                      <div className="text-center">
                        <div className={cn("text-2xl font-bold", getScoreColor(app.aiScore || 0))}>
                          {app.aiScore || 0}%
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          AI Score
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">{formatDate(app.appliedAt)}</p>
                      </div>
                      
                      <Button variant="outline" onClick={() => viewDetails(app)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Review
                      </Button>
                    </div>
                  </div>
                  
                  {/* AI Insights Preview */}
                  {app.aiInsights && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        <span className="font-medium text-foreground">AI Summary: </span>
                        {app.aiInsights.summary}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Application Detail Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            {selectedApplication && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-lg font-bold text-primary">
                        {selectedApplication.applicantName?.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <span>{selectedApplication.applicantName}</span>
                      <Badge className={cn("ml-2", getStatusColor(selectedApplication.status))}>
                        {selectedApplication.status}
                      </Badge>
                    </div>
                  </DialogTitle>
                  <DialogDescription>
                    Applied for {getJobTitle(selectedApplication.jobId)} • {formatDate(selectedApplication.appliedAt)}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Contact Info */}
                  <div className="flex flex-wrap gap-4">
                    <a
                      href={`mailto:${selectedApplication.applicantEmail}`}
                      className="flex items-center gap-2 text-sm text-primary hover:underline"
                    >
                      <Mail className="w-4 h-4" />
                      {selectedApplication.applicantEmail}
                    </a>
                  </div>

                  {/* AI Analysis */}
                  {selectedApplication.aiInsights && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-primary" />
                          AI Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className={cn("text-4xl font-bold", getScoreColor(selectedApplication.aiScore || 0))}>
                            {selectedApplication.aiScore || 0}%
                          </div>
                          <p className="text-muted-foreground flex-1">
                            {selectedApplication.aiInsights.recommendation}
                          </p>
                        </div>
                        
                        <p className="text-foreground">{selectedApplication.aiInsights.summary}</p>
                        
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium text-green-600 mb-2">Strengths</h4>
                            <ul className="space-y-1">
                              {selectedApplication.aiInsights.strengths?.map((s, i) => (
                                <li key={i} className="text-sm flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                  {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-medium text-red-600 mb-2">Gaps</h4>
                            <ul className="space-y-1">
                              {selectedApplication.aiInsights.gaps?.map((g, i) => (
                                <li key={i} className="text-sm flex items-center gap-2">
                                  <XCircle className="w-4 h-4 text-red-500" />
                                  {g}
                                </li>
                              ))}
                              {(!selectedApplication.aiInsights.gaps || selectedApplication.aiInsights.gaps.length === 0) && (
                                <li className="text-sm text-muted-foreground">No significant gaps identified</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Cover Letter */}
                  {selectedApplication.coverLetter && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <FileText className="w-5 h-5" />
                          Cover Letter
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground whitespace-pre-wrap">
                          {selectedApplication.coverLetter}
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t">
                    <Button
                      onClick={() => updateStatus(selectedApplication._id!, 'reviewing')}
                      variant="outline"
                      disabled={isUpdating}
                    >
                      Mark as Reviewing
                    </Button>
                    <Button
                      onClick={() => updateStatus(selectedApplication._id!, 'interview')}
                      variant="outline"
                      disabled={isUpdating}
                    >
                      Schedule Interview
                    </Button>
                    <Button
                      onClick={() => updateStatus(selectedApplication._id!, 'selected')}
                      className="bg-green-600 hover:bg-green-700"
                      disabled={isUpdating}
                    >
                      {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Select Candidate
                    </Button>
                    <Button
                      onClick={() => updateStatus(selectedApplication._id!, 'rejected')}
                      variant="destructive"
                      disabled={isUpdating}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default ApplicationsReview;
